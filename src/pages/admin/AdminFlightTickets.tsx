import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Upload, FileSpreadsheet, FileArchive, Files, CheckCircle2, AlertCircle, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';

type GuestRow = {
  id: string;
  full_name_ar: string | null;
  full_name_en: string | null;
  email: string;
};

type ParsedRow = {
  name: string;
  outbound_date?: string;
  outbound_time?: string;
  outbound_origin?: string;
  outbound_destination?: string;
  return_date?: string;
  return_time?: string;
  return_origin?: string;
  return_destination?: string;
};

const normalize = (s: string) =>
  (s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '') // arabic diacritics
    .replace(/[إأآا]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const matchGuest = (rawName: string, guests: GuestRow[]): GuestRow | null => {
  const target = normalize(rawName);
  if (!target) return null;
  // Exact match
  const found = guests.find(
    (g) => normalize(g.full_name_ar || '') === target || normalize(g.full_name_en || '') === target,
  );
  if (found) return found;
  // Token-overlap (>=2 shared tokens or all tokens of shorter side)
  const targetTokens = target.split(/\s+/).filter((x) => x.length > 1);
  if (!targetTokens.length) return null;
  let bestScore = 0;
  let best: GuestRow | null = null;
  for (const g of guests) {
    for (const candidate of [g.full_name_ar, g.full_name_en]) {
      const c = normalize(candidate || '');
      if (!c) continue;
      const cTokens = c.split(/\s+/).filter((x) => x.length > 1);
      const shared = targetTokens.filter((t) => cTokens.includes(t)).length;
      if (shared > bestScore && shared >= Math.min(2, targetTokens.length, cTokens.length)) {
        bestScore = shared;
        best = g;
      }
    }
  }
  return best;
};

const findCol = (headers: string[], keys: string[]) =>
  headers.findIndex((h) => keys.some((k) => normalize(h).includes(normalize(k))));

const AdminFlightTickets: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [zipFiles, setZipFiles] = useState<{ name: string; blob: Blob }[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const { data: guests = [] } = useQuery({
    queryKey: ['admin_all_guests_for_tickets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name_ar, full_name_en, email');
      if (error) throw error;
      return data as GuestRow[];
    },
  });

  const { data: tickets = [], refetch } = useQuery({
    queryKey: ['admin_all_tickets'],
    queryFn: async () => {
      const { data, error } = await supabase.from('flight_tickets').select('*');
      if (error) throw error;
      return data;
    },
  });

  const handleExcel = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<any>(sheet, { defval: '' });
      if (!rows.length) {
        toast.error(t('الملف فارغ', 'Empty file'));
        return;
      }
      const headers = Object.keys(rows[0]);
      const nameCol = headers[findCol(headers, ['name', 'الاسم', 'guest', 'ضيف'])] || headers[0];
      const outDateCol = headers[findCol(headers, ['outbound date', 'departure date', 'تاريخ الذهاب', 'تاريخ المغادرة'])];
      const outTimeCol = headers[findCol(headers, ['outbound time', 'departure time', 'وقت الذهاب', 'وقت المغادرة'])];
      const outOriginCol = headers[findCol(headers, ['outbound from', 'departure from', 'من'])];
      const outDestCol = headers[findCol(headers, ['outbound to', 'departure to', 'إلى', 'الى'])];
      const retDateCol = headers[findCol(headers, ['return date', 'تاريخ العودة', 'تاريخ الرجوع'])];
      const retTimeCol = headers[findCol(headers, ['return time', 'وقت العودة', 'وقت الرجوع'])];
      const retOriginCol = headers[findCol(headers, ['return from'])];
      const retDestCol = headers[findCol(headers, ['return to'])];

      const parsed: ParsedRow[] = rows
        .map((r) => ({
          name: String(r[nameCol] || '').trim(),
          outbound_date: outDateCol ? String(r[outDateCol] || '').trim() : '',
          outbound_time: outTimeCol ? String(r[outTimeCol] || '').trim() : '',
          outbound_origin: outOriginCol ? String(r[outOriginCol] || '').trim() : '',
          outbound_destination: outDestCol ? String(r[outDestCol] || '').trim() : '',
          return_date: retDateCol ? String(r[retDateCol] || '').trim() : '',
          return_time: retTimeCol ? String(r[retTimeCol] || '').trim() : '',
          return_origin: retOriginCol ? String(r[retOriginCol] || '').trim() : '',
          return_destination: retDestCol ? String(r[retDestCol] || '').trim() : '',
        }))
        .filter((x) => x.name);
      setParsedRows(parsed);
      toast.success(t(`تم تحميل ${parsed.length} صف`, `Loaded ${parsed.length} rows`));
    } catch (e: any) {
      toast.error(e.message || 'Parse failed');
    }
  };

  const handleZip = async (file: File) => {
    try {
      const zip = await JSZip.loadAsync(file);
      const files: { name: string; blob: Blob }[] = [];
      const entries = Object.values(zip.files).filter((f) => !f.dir && /\.pdf$/i.test(f.name));
      for (const entry of entries) {
        const blob = await entry.async('blob');
        files.push({ name: entry.name.split('/').pop() || entry.name, blob });
      }
      setZipFiles(files);
      toast.success(t(`تم استخراج ${files.length} ملف PDF`, `Extracted ${files.length} PDF files`));
    } catch (e: any) {
      toast.error(e.message || 'Zip parse failed');
    }
  };

  // Decide direction from filename keywords
  const detectDirection = (filename: string): 'outbound' | 'return' | null => {
    const n = filename.toLowerCase();
    if (/(return|عوده|عودة|رجوع|inbound)/i.test(n)) return 'return';
    if (/(outbound|departure|ذهاب|مغادره|مغادرة)/i.test(n)) return 'outbound';
    return null;
  };

  // Match a PDF filename to a guest by looking for any guest's name tokens in the filename
  const matchFileToGuest = (filename: string): GuestRow | null => {
    const cleaned = normalize(filename.replace(/\.pdf$/i, '').replace(/[_\-.]/g, ' '));
    if (!cleaned) return null;
    const fileTokens = cleaned.split(/\s+/).filter((x) => x.length > 1);
    let bestScore = 0;
    let best: GuestRow | null = null;
    for (const g of guests) {
      for (const candidate of [g.full_name_ar, g.full_name_en, g.email]) {
        const c = normalize((candidate || '').replace(/@.*/, ''));
        if (!c) continue;
        const cTokens = c.split(/\s+/).filter((x) => x.length > 1);
        if (!cTokens.length) continue;
        const shared = cTokens.filter((t) => fileTokens.includes(t)).length;
        const minLen = Math.min(cTokens.length, fileTokens.length);
        if (shared >= Math.max(2, Math.ceil(minLen * 0.5)) && shared > bestScore) {
          bestScore = shared;
          best = g;
        }
      }
    }
    return best;
  };

  const runDistribute = async () => {
    if (!zipFiles.length) {
      toast.error(t('ارفع ملف ZIP أولاً', 'Upload the ZIP first'));
      return;
    }
    setBusy(true);
    setProgress({ done: 0, total: zipFiles.length });
    let success = 0;
    const unmatched: string[] = [];

    for (const f of zipFiles) {
      const guest = matchFileToGuest(f.name);
      if (!guest) {
        unmatched.push(f.name);
        setProgress((p) => ({ ...p, done: p.done + 1 }));
        continue;
      }
      // Single PDF per guest contains BOTH outbound and return flights.
      // Upload once and create two ticket rows pointing to the same file.
      const safeName = f.name.replace(/[^\w.-]/g, '_');
      const path = `${guest.id}/combined-${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage
        .from('flight-tickets')
        .upload(path, f.blob, { contentType: 'application/pdf', upsert: true });
      if (upErr) {
        unmatched.push(`${f.name} (upload error)`);
        setProgress((p) => ({ ...p, done: p.done + 1 }));
        continue;
      }
      // Find row in parsed for metadata
      const meta = parsedRows.find((r) => matchGuest(r.name, [guest])?.id === guest.id);

      // Remove old files for this guest (both directions) if they pointed to different paths
      const oldTickets = tickets.filter((x: any) => x.user_id === guest.id);
      const oldPaths = Array.from(
        new Set(oldTickets.map((x: any) => x.storage_path).filter((p: string) => p && p !== path)),
      );
      if (oldPaths.length) {
        await supabase.storage.from('flight-tickets').remove(oldPaths as string[]);
      }

      for (const direction of ['outbound', 'return'] as const) {
        const payload: any = {
          user_id: guest.id,
          direction,
          storage_path: path,
          file_name: f.name,
          matched_name: meta?.name || null,
          flight_date: direction === 'outbound' ? meta?.outbound_date : meta?.return_date,
          flight_time: direction === 'outbound' ? meta?.outbound_time : meta?.return_time,
          origin: direction === 'outbound' ? meta?.outbound_origin : meta?.return_origin,
          destination: direction === 'outbound' ? meta?.outbound_destination : meta?.return_destination,
        };
        await supabase
          .from('flight_tickets')
          .upsert(payload, { onConflict: 'user_id,direction' });
      }
      success++;
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }

    setBusy(false);
    qc.invalidateQueries({ queryKey: ['admin_all_tickets'] });
    refetch();
    if (unmatched.length) {
      toast.warning(t(`تم رفع ${success}، تعذر مطابقة ${unmatched.length} ملف`, `Uploaded ${success}, could not match ${unmatched.length} file(s)`));
      console.warn('Unmatched files:', unmatched);
    } else {
      toast.success(t(`تم رفع ${success} تذكرة بنجاح`, `Uploaded ${success} tickets`));
    }
  };

  const deleteTicket = async (tk: any) => {
    if (!confirm(t('حذف هذه التذكرة؟', 'Delete this ticket?'))) return;
    // Only remove the file if no other ticket row references the same storage_path
    const others = tickets.filter((x: any) => x.id !== tk.id && x.storage_path === tk.storage_path);
    if (!others.length) {
      await supabase.storage.from('flight-tickets').remove([tk.storage_path]);
    }
    await supabase.from('flight_tickets').delete().eq('id', tk.id);
    refetch();
    toast.success(t('تم الحذف', 'Deleted'));
  };

  const openTicket = async (path: string) => {
    const { data } = await supabase.storage.from('flight-tickets').createSignedUrl(path, 600);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  const ticketsByGuest = React.useMemo(() => {
    const m: Record<string, any[]> = {};
    tickets.forEach((tk: any) => {
      m[tk.user_id] = m[tk.user_id] || [];
      m[tk.user_id].push(tk);
    });
    return m;
  }, [tickets]);

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 max-w-5xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold mb-1">{t('التذاكر والتصاريح', 'Tickets and passes')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('ارفع جدول الضيوف (Excel) ثم ملف ZIP يحتوي PDFs لتوزيعها تلقائيًا.', 'Upload the guest sheet (Excel), then a ZIP of PDFs to auto-distribute.')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Excel upload */}
          <label className="bg-card border-2 border-dashed border-border rounded-2xl p-5 cursor-pointer hover:border-primary/50 transition block">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm">{t('ملف Excel للضيوف', 'Guests Excel')}</p>
                <p className="text-xs text-muted-foreground">{t('الاسم + مواعيد الذهاب والعودة', 'Name + arrival and departure times')}</p>
              </div>
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleExcel(e.target.files[0])}
            />
            {parsedRows.length > 0 && (
              <p className="text-xs text-primary mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {parsedRows.length} {t('صف', 'rows')}
              </p>
            )}
          </label>

          {/* ZIP upload */}
          <label className="bg-card border-2 border-dashed border-border rounded-2xl p-5 cursor-pointer hover:border-primary/50 transition block">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-ochre-soft/10 flex items-center justify-center">
                <FileArchive className="w-5 h-5 text-rust" />
              </div>
              <div>
                <p className="font-semibold text-sm">{t('ملف ZIP يحوي PDFs', 'PDFs ZIP archive')}</p>
                <p className="text-xs text-muted-foreground">{t('سمِّ الملفات باسم الضيف', 'Name files by guest name')}</p>
              </div>
            </div>
            <input
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleZip(e.target.files[0])}
            />
            {zipFiles.length > 0 && (
              <p className="text-xs text-rust mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {zipFiles.length} PDF
              </p>
            )}
          </label>
        </div>

        <button
          onClick={runDistribute}
          disabled={busy || !zipFiles.length}
          className="w-full md:w-auto bg-primary text-primary-foreground rounded-xl px-6 py-3 font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          {busy
            ? t(`جارٍ الرفع... (${progress.done}/${progress.total})`, `Uploading... (${progress.done}/${progress.total})`)
            : t('توزيع الملفات على الحضور', 'Assign documents to attendees')}
        </button>

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Files className="w-4 h-4 text-primary" />
              {t('التذاكر المرفوعة', 'Uploaded tickets')}
            </h2>
            <span className="text-xs text-muted-foreground">
              {Object.keys(ticketsByGuest).length}/{guests.length}
            </span>
          </div>
          <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
            {guests.map((g) => {
              const userTickets = ticketsByGuest[g.id] || [];
              const tk = userTickets[0];
              return (
                <div key={g.id} className="p-3 flex items-center gap-3 text-sm">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{g.full_name_ar || g.full_name_en || g.email}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{g.email}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {tk ? (
                      <>
                        <button onClick={() => openTicket(tk.storage_path)} className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {t('تذكرة', 'Ticket')}
                        </button>
                        <button onClick={() => deleteTicket(tk)} className="p-1 text-destructive">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-muted text-muted-foreground text-xs flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {t('لم تُرفع', 'Missing')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminFlightTickets;
