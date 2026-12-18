import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Download, Users, CheckCircle2, Hourglass, RefreshCw } from 'lucide-react';

type Row = {
  user_id: string;
  full_name_ar: string | null;
  full_name_en: string | null;
  email: string | null;
  phone: string | null;
  registered_at: string;
  is_waitlist: boolean;
  position: number;
};

type ItemOption = { id: string; day_num: number; time: string; title_ar: string | null; title_en: string | null; max_capacity: number | null };

/**
 * Live Lists — a real-time roster for any bookable schedule item (excursions,
 * tournaments, workshops). Replaces one-off "list for X" screens: pick the
 * item, watch sign-ups and the waitlist, export CSV.
 */
const AdminLiveList: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const [search, setSearch] = useState('');
  const [itemId, setItemId] = useState<string>('');

  // Bookable items: anything with a capacity or in the tournaments/program tabs.
  const { data: items } = useQuery({
    queryKey: ['live_list_items'],
    queryFn: async () => {
      const { data } = await supabase
        .from('schedule_items')
        .select('id, day_num, time, title_ar, title_en, max_capacity, tab')
        .eq('is_active', true)
        .or('max_capacity.not.is.null,tab.eq.tournaments,is_organizer_reserved.eq.true')
        .order('day_num')
        .order('time');
      return (data || []) as ItemOption[];
    },
  });

  const selectedId = itemId || items?.[0]?.id || '';

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['live_list', selectedId],
    refetchInterval: 15000,
    enabled: !!selectedId,
    queryFn: async () => {
      const [itemRes, regRes, statusRes] = await Promise.all([
        supabase.from('schedule_items').select('max_capacity, title_ar, title_en, time, end_time, location, day_num').eq('id', selectedId).maybeSingle(),
        supabase.from('tournament_registrations').select('user_id, registered_at').eq('schedule_item_id', selectedId),
        supabase.from('guest_activity_status').select('user_id, updated_at').eq('schedule_item_id', selectedId).eq('status', 'going'),
      ]);

      const firstSeen = new Map<string, string>();
      (regRes.data || []).forEach((r: any) => {
        const cur = firstSeen.get(r.user_id);
        if (!cur || r.registered_at < cur) firstSeen.set(r.user_id, r.registered_at);
      });
      (statusRes.data || []).forEach((r: any) => {
        const cur = firstSeen.get(r.user_id);
        if (!cur || (r.updated_at && r.updated_at < cur)) firstSeen.set(r.user_id, r.updated_at);
      });

      const userIds = Array.from(firstSeen.keys());
      if (userIds.length === 0) return { item: itemRes.data, rows: [] as Row[] };

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name_ar, full_name_en, email, phone')
        .in('id', userIds);

      const pmap = new Map((profiles || []).map((p: any) => [p.id, p]));
      const cap = itemRes.data?.max_capacity ?? null;

      const rows: Row[] = userIds
        .map((uid) => ({ uid, ts: firstSeen.get(uid)! }))
        .sort((a, b) => a.ts.localeCompare(b.ts))
        .map((r, idx) => {
          const p = pmap.get(r.uid) || {};
          return {
            user_id: r.uid,
            full_name_ar: p.full_name_ar || null,
            full_name_en: p.full_name_en || null,
            email: p.email || null,
            phone: p.phone || null,
            registered_at: r.ts,
            is_waitlist: cap != null && idx >= cap,
            position: idx + 1,
          };
        });

      return { item: itemRes.data, rows };
    },
  });

  const filtered = useMemo(() => {
    const rows = data?.rows || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.full_name_ar || '').toLowerCase().includes(q) ||
        (r.full_name_en || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q)
    );
  }, [data, search]);

  const confirmed = (data?.rows || []).filter((r) => !r.is_waitlist);
  const waitlist = (data?.rows || []).filter((r) => r.is_waitlist);
  const itemTitle = data?.item ? (lang === 'ar' ? data.item.title_ar : data.item.title_en) || data.item.title_ar || data.item.title_en : '';

  const exportCsv = () => {
    const rows = data?.rows || [];
    const header = ['#', 'Status', 'Name (AR)', 'Name (EN)', 'Email', 'Phone', 'Registered At'];
    const lines = [header.join(',')].concat(
      rows.map((r) =>
        [
          r.position,
          r.is_waitlist ? 'Waitlist' : 'Confirmed',
          `"${(r.full_name_ar || '').replace(/"/g, '""')}"`,
          `"${(r.full_name_en || '').replace(/"/g, '""')}"`,
          r.email || '',
          r.phone || '',
          r.registered_at,
        ].join(',')
      )
    );
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `live-list-${(itemTitle || 'item').replace(/[^\w-]+/g, '-').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 max-w-4xl mx-auto" dir={dir}>
        <div className="mb-5">
          <h1 className="text-2xl font-bold">{t('القوائم المباشرة', 'Live Lists')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('قائمة مباشرة بكل المسجلين في أي نشاط — تتحدث تلقائياً كل 15 ثانية.', 'A live roster of sign-ups for any activity — refreshes every 15 seconds.')}
          </p>
        </div>

        {/* Item picker */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{t('النشاط', 'Activity')}</label>
          <select
            value={selectedId}
            onChange={(e) => setItemId(e.target.value)}
            className="w-full h-11 rounded-xl border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {(items || []).map((it) => {
              const title = (lang === 'ar' ? it.title_ar : it.title_en) || it.title_ar || it.title_en;
              return (
                <option key={it.id} value={it.id}>
                  {t('اليوم', 'Day')} {it.day_num} · {it.time} · {title}
                  {it.max_capacity ? ` (${t('السعة', 'cap')} ${it.max_capacity})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="rounded-xl border bg-card p-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs"><Users className="w-3.5 h-3.5" />{t('الإجمالي', 'Total')}</div>
            <div className="text-2xl font-bold mt-1">{data?.rows.length || 0}</div>
          </div>
          <div className="rounded-xl border bg-green-50 border-green-200 p-3">
            <div className="flex items-center gap-2 text-green-700 text-xs"><CheckCircle2 className="w-3.5 h-3.5" />{t('مؤكد', 'Confirmed')}</div>
            <div className="text-2xl font-bold mt-1 text-green-800">{confirmed.length}</div>
          </div>
          <div className="rounded-xl border bg-yellow-50 border-yellow-200 p-3">
            <div className="flex items-center gap-2 text-yellow-700 text-xs"><Hourglass className="w-3.5 h-3.5" />{t('قائمة الانتظار', 'Waitlist')}</div>
            <div className="text-2xl font-bold mt-1 text-yellow-800">{waitlist.length}</div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('ابحث بالاسم أو البريد...', 'Search by name or email...')}
              className="ps-9"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => refetch()} title={t('تحديث', 'Refresh')}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" onClick={exportCsv} disabled={!data?.rows.length}>
            <Download className="w-4 h-4 me-1" />
            {t('CSV', 'CSV')}
          </Button>
        </div>

        {/* List */}
        {!selectedId ? (
          <div className="text-center py-10 text-muted-foreground border border-dashed rounded-xl">
            {t('لا توجد أنشطة قابلة للحجز في الجدول بعد.', 'No bookable activities in the schedule yet.')}
          </div>
        ) : isLoading ? (
          <div className="text-center py-10 text-muted-foreground animate-pulse">{t('جارٍ التحميل...', 'Loading...')}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground border border-dashed rounded-xl">
            {t('لا توجد نتائج', 'No results')}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filtered.map((r) => (
              <div
                key={r.user_id}
                className={`flex items-center gap-3 p-3 rounded-xl border ${r.is_waitlist ? 'bg-yellow-50 border-yellow-300' : 'bg-card border-border'}`}
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    r.is_waitlist ? 'bg-yellow-200 text-yellow-900' : 'bg-primary/10 text-primary'
                  }`}
                >
                  {r.position}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{r.full_name_ar || r.full_name_en || r.email}</p>
                  <p className="text-xs text-muted-foreground truncate">{r.full_name_en || r.email}</p>
                </div>
                {r.is_waitlist ? (
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-yellow-200 text-yellow-900 whitespace-nowrap">
                    ⏳ {t('انتظار', 'Waitlist')}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-green-100 text-green-800 whitespace-nowrap">
                    ✓ {t('مؤكد', 'Confirmed')}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminLiveList;
