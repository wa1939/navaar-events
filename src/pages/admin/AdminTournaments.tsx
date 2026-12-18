import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import QRScanner from '@/components/QRScanner';
import { Trophy, Plus, Users, Swords, Dumbbell, QrCode, Shuffle, Medal, Trash2, ChevronDown, ChevronUp, Save, X } from 'lucide-react';
import { toast } from 'sonner';

type Tournament = {
  id: string;
  schedule_item_id: string;
  format: string;
  team_size: number | null;
  registration_open: boolean;
  registration_deadline: string | null;
  allow_free_agent: boolean;
  max_teams: number | null;
  status: string;
  schedule_items: { title_ar: string; title_en: string } | null;
};

const AdminTournaments: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [scanTournamentId, setScanTournamentId] = useState<string | null>(null);

  const { data: tournaments } = useQuery({
    queryKey: ['admin_tournaments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournaments').select('*, schedule_items(title_ar, title_en)').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Tournament[];
    },
  });

  const { data: scheduleItems } = useQuery({
    queryKey: ['admin_tournament_schedule_items'],
    queryFn: async () => {
      const { data, error } = await supabase.from('schedule_items').select('id, title_ar, title_en').eq('tab', 'tournaments');
      if (error) throw error;
      return data;
    },
  });

  return (
    <AdminLayout>
      <div className="p-3 md:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg md:text-xl font-bold truncate">{t('إدارة البطولات', 'Tournament Management')}</h1>
          <Button onClick={() => setShowCreate(!showCreate)} size="sm" className="bg-wine text-primary-foreground flex-shrink-0">
            <Plus className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">{t('بطولة جديدة', 'New Tournament')}</span><span className="sm:hidden">{t('جديد', 'New')}</span>
          </Button>
        </div>

        {showCreate && <CreateTournamentForm scheduleItems={scheduleItems || []} onClose={() => setShowCreate(false)} />}

        <div className="space-y-2">
          {(tournaments || []).map(tournament => (
            <TournamentAdmin
              key={tournament.id}
              tournament={tournament}
              expanded={expandedId === tournament.id}
              onToggle={() => setExpandedId(expandedId === tournament.id ? null : tournament.id)}
              onScan={() => setScanTournamentId(tournament.id)}
            />
          ))}
          {(!tournaments || tournaments.length === 0) && (
            <p className="text-sm text-muted-foreground text-center py-8">{t('لا توجد بطولات', 'No tournaments')}</p>
          )}
        </div>

        {scanTournamentId && (
          <QRScanner
            onScan={async (data) => {
              try {
                let userId = data;
                try {
                  const parsed = JSON.parse(data);
                  if (parsed?.type === 'navaar-checkin' && parsed?.userId) {
                    userId = parsed.userId;
                  } else {
                    throw new Error('invalid');
                  }
                } catch {
                  toast.error(t('QR غير صالح', 'Invalid QR code'));
                  return;
                }
                const scheduleItemId = tournaments?.find(t => t.id === scanTournamentId)?.schedule_item_id;
                if (!scheduleItemId) {
                  toast.error(t('لا يوجد نشاط مرتبط', 'No linked activity'));
                  return;
                }
                const { error } = await supabase.from('attendance_log').upsert({
                  schedule_item_id: scheduleItemId,
                  user_id: userId,
                  checked_in_by: (await supabase.auth.getUser()).data.user?.id,
                }, { onConflict: 'user_id,schedule_item_id' });
                if (error) throw error;
                toast.success(t('تم تسجيل الحضور', 'Attendance recorded'));
                setScanTournamentId(null);
              } catch (e: any) {
                toast.error(e.message);
              }
            }}
            onClose={() => setScanTournamentId(null)}
          />
        )}
      </div>
    </AdminLayout>
  );
};

const CreateTournamentForm: React.FC<{ scheduleItems: any[]; onClose: () => void }> = ({ scheduleItems, onClose }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    schedule_item_id: scheduleItems[0]?.id || '',
    format: 'solo',
    team_size: 5,
    allow_free_agent: true,
    max_teams: '',
    registration_deadline: '',
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('tournaments').insert({
        schedule_item_id: form.schedule_item_id,
        format: form.format as any,
        team_size: form.format === 'team' ? form.team_size : null,
        allow_free_agent: form.allow_free_agent,
        max_teams: form.max_teams ? parseInt(form.max_teams) : null,
        registration_deadline: form.registration_deadline || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_tournaments'] });
      toast.success(t('تم إنشاء البطولة', 'Tournament created'));
      onClose();
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="bg-card rounded-2xl p-3 md:p-4 border-2 border-primary/30 shadow-elevated space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm">{t('بطولة جديدة', 'New Tournament')}</h3>
        <button onClick={onClose}><X className="w-4 h-4" /></button>
      </div>
      <select value={form.schedule_item_id} onChange={e => setForm(f => ({ ...f, schedule_item_id: e.target.value }))}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs">
        {scheduleItems.map(si => <option key={si.id} value={si.id}>{si.title_en} / {si.title_ar}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <select value={form.format} onChange={e => setForm(f => ({ ...f, format: e.target.value }))}
          className="rounded-md border border-input bg-background px-2 py-2 text-xs">
          <option value="solo">{t('فردي', 'Solo')}</option>
          <option value="team">{t('فرق', 'Team')}</option>
          <option value="1v1">{t('1 ضد 1', '1v1')}</option>
          <option value="fitness">{t('لياقة', 'Fitness')}</option>
        </select>
        {form.format === 'team' ? (
          <Input type="number" placeholder={t('حجم الفريق (مثال: 5)', 'Team size (e.g. 5)')} value={form.team_size} onChange={e => setForm(f => ({ ...f, team_size: parseInt(e.target.value) || 5 }))} className="text-xs" />
        ) : (
          <div />
        )}
      </div>
      {form.format === 'team' && (
        <div className="grid grid-cols-2 gap-2">
          <Input placeholder={t('الحد الأقصى للفرق', 'Max teams')} value={form.max_teams} onChange={e => setForm(f => ({ ...f, max_teams: e.target.value }))} className="text-xs" />
          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input type="checkbox" checked={form.allow_free_agent} onChange={e => setForm(f => ({ ...f, allow_free_agent: e.target.checked }))} className="rounded" />
            {t('لاعبين حرين', 'Free agents')}
          </label>
        </div>
      )}
      <Input type="datetime-local" placeholder={t('آخر موعد', 'Deadline')} value={form.registration_deadline} onChange={e => setForm(f => ({ ...f, registration_deadline: e.target.value }))} className="text-xs" />
      <Button onClick={() => createMut.mutate()} disabled={!form.schedule_item_id || createMut.isPending} className="w-full text-xs">
        <Save className="w-4 h-4 mr-1" /> {t('إنشاء البطولة', 'Create Tournament')}
      </Button>
    </div>
  );
};

const TournamentAdmin: React.FC<{ tournament: Tournament; expanded: boolean; onToggle: () => void; onScan: () => void }> = ({ tournament, expanded, onToggle, onScan }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();

  const { data: participants } = useQuery({
    queryKey: ['admin_t_participants', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_participants').select('*').eq('tournament_id', tournament.id);
      if (error) throw error;
      const userIds = (data || []).map(p => p.user_id);
      const profilesMap: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name_ar, full_name_en, email').in('id', userIds);
        (profiles || []).forEach(p => { profilesMap[p.id] = p; });
      }
      return (data || []).map(p => ({ ...p, profiles: profilesMap[p.user_id] || null }));
    },
    enabled: expanded,
  });

  const { data: teams } = useQuery({
    queryKey: ['admin_t_teams', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_teams').select('*').eq('tournament_id', tournament.id);
      if (error) throw error;
      return data;
    },
    enabled: expanded,
  });

  const { data: matches } = useQuery({
    queryKey: ['admin_t_matches', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_matches').select('*').eq('tournament_id', tournament.id).order('round').order('match_order');
      if (error) throw error;
      return data;
    },
    enabled: expanded,
  });

  const toggleRegMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('tournaments').update({ registration_open: !tournament.registration_open }).eq('id', tournament.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin_tournaments'] }),
  });

  const updateStatusMut = useMutation({
    mutationFn: async (status: string) => {
      const { error } = await supabase.from('tournaments').update({ status: status as any }).eq('id', tournament.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_tournaments'] });
      toast.success(t('تم التحديث', 'Updated'));
    },
  });

  const assignFreeAgentsMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('assign_free_agents_to_teams', { p_tournament_id: tournament.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_t_participants', tournament.id] });
      qc.invalidateQueries({ queryKey: ['admin_t_teams', tournament.id] });
      toast.success(t('تم توزيع اللاعبين', 'Free agents assigned'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const generateBracketMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('generate_full_bracket', { p_tournament_id: tournament.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_t_matches', tournament.id] });
      toast.success(t('تم إنشاء الجدول الكامل (يتأهل الفائزون تلقائيًا)', 'Full bracket generated (winners auto-advance)'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addLatecomersMut = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('add_latecomers_to_bracket', { p_tournament_id: tournament.id });
      if (error) throw error;
      return data as number;
    },
    onSuccess: (added) => {
      qc.invalidateQueries({ queryKey: ['admin_t_matches', tournament.id] });
      toast.success(t(`تمت إضافة ${added} مشارك للجدول`, `Added ${added} latecomer(s) to bracket`));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('tournaments').delete().eq('id', tournament.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_tournaments'] });
      toast.success(t('تم الحذف', 'Deleted'));
    },
  });

  const fmtIcon = tournament.format === 'team' ? <Users className="w-4 h-4" /> : tournament.format === '1v1' ? <Swords className="w-4 h-4" /> : tournament.format === 'fitness' ? <Dumbbell className="w-4 h-4" /> : <Trophy className="w-4 h-4" />;
  const statusColor = tournament.status === 'upcoming' ? 'text-primary' : tournament.status === 'in_progress' ? 'text-accent-foreground' : 'text-muted-foreground';
  const freeAgents = (participants || []).filter(p => p.is_free_agent && !p.team_id);

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-3 flex items-center gap-2 cursor-pointer" onClick={onToggle}>
        <div className="text-rust flex-shrink-0">{fmtIcon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-xs md:text-sm font-semibold truncate">{tournament.schedule_items ? t(tournament.schedule_items.title_ar, tournament.schedule_items.title_en) : 'Tournament'}</p>
          <div className="flex items-center gap-2 text-[10px] flex-wrap">
            <span className={`font-bold ${statusColor}`}>{tournament.status}</span>
            <span className="text-muted-foreground">{tournament.registration_open ? t('مفتوح', 'Open') : t('مغلق', 'Closed')}</span>
            {tournament.team_size && <span className="text-muted-foreground">{tournament.team_size}v{tournament.team_size}</span>}
          </div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); deleteMut.mutate(); }} className="p-1.5 rounded-lg bg-destructive/10 text-destructive flex-shrink-0"><Trash2 className="w-3 h-3" /></button>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
      </div>

      {expanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-border pt-3">
          {/* Controls — stacked on mobile */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Button size="sm" variant="outline" onClick={() => toggleRegMut.mutate()} className="text-xs w-full sm:w-auto">
              {tournament.registration_open ? t('أغلق التسجيل', 'Close Reg') : t('افتح التسجيل', 'Open Reg')}
            </Button>
            <select value={tournament.status} onChange={e => updateStatusMut.mutate(e.target.value)}
              className="rounded-md border border-input bg-background px-2 py-1.5 text-xs w-full sm:w-auto">
              <option value="upcoming">{t('قادمة', 'Upcoming')}</option>
              <option value="in_progress">{t('جارية', 'In Progress')}</option>
              <option value="completed">{t('انتهت', 'Completed')}</option>
            </select>
            <Button size="sm" variant="outline" onClick={onScan} className="text-xs w-full sm:w-auto">
              <QrCode className="w-3.5 h-3.5 mr-1" />{t('مسح حضور', 'Scan')}
            </Button>
          </div>

          {/* Team controls */}
          {tournament.format === 'team' && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button size="sm" variant="outline" onClick={() => assignFreeAgentsMut.mutate()} className="text-xs w-full sm:w-auto" disabled={freeAgents.length === 0}>
                <Shuffle className="w-3.5 h-3.5 mr-1" />{t(`وزّع ${freeAgents.length} لاعب`, `Assign ${freeAgents.length} agents`)}
              </Button>
            </div>
          )}

          {/* Bracket gen */}
          {(tournament.format === '1v1' || tournament.format === 'team') && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button size="sm" variant="outline" onClick={() => generateBracketMut.mutate()} className="text-xs w-full sm:w-auto">
                <Shuffle className="w-3.5 h-3.5 mr-1" />{t('أنشئ جدول كامل', 'Generate Full Bracket')}
              </Button>
              {matches && matches.length > 0 && (
                <Button size="sm" variant="outline" onClick={() => addLatecomersMut.mutate()} className="text-xs w-full sm:w-auto">
                  <Plus className="w-3.5 h-3.5 mr-1" />{t('أضف المتأخرين للجدول', 'Add latecomers')}
                </Button>
              )}
            </div>
          )}

          {/* Teams overview */}
          {tournament.format === 'team' && teams && teams.length > 0 && (
            <div>
              <h4 className="text-xs font-bold mb-1">{t('الفرق', 'Teams')} ({teams.length})</h4>
              <div className="space-y-1">
                {teams.map(team => {
                  const members = (participants || []).filter(p => p.team_id === team.id);
                  return (
                    <div key={team.id} className="bg-muted/30 rounded-lg px-2 py-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">{team.name}</span>
                        <span className="text-muted-foreground">{members.length}/{tournament.team_size || '?'}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {members.map(m => {
                          const ar = (m as any).profiles?.full_name_ar;
                          const en = (m as any).profiles?.full_name_en;
                          return (
                            <span key={m.id} className="text-[10px] bg-background px-1.5 py-0.5 rounded-full">
                              {t(ar || en || '—', en || ar || '—')}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Participants */}
          <div>
            <h4 className="text-xs font-bold mb-1">{t('المشاركون', 'Participants')} ({participants?.length || 0})</h4>
            <div className="space-y-0.5 max-h-40 overflow-y-auto">
              {(participants || []).map(p => {
                const ar = (p as any).profiles?.full_name_ar;
                const en = (p as any).profiles?.full_name_en;
                const email = (p as any).profiles?.email;
                return (
                <div key={p.id} className="flex items-center gap-2 text-[11px] bg-muted/20 rounded-lg px-2 py-1">
                  <span className="flex-1 truncate">{t(ar || en || email || '—', en || ar || email || '—')}</span>
                  {p.is_free_agent && !p.team_id && <span className="text-[10px] text-rust font-bold flex-shrink-0">{t('حر', 'Free')}</span>}
                  {p.team_id && <span className="text-[10px] text-muted-foreground flex-shrink-0">{teams?.find(t => t.id === p.team_id)?.name}</span>}
                </div>
                );
              })}
            </div>
          </div>

          {/* Matches */}
          {matches && matches.length > 0 && (
            <div>
              <h4 className="text-xs font-bold mb-1">{t('المباريات', 'Matches')}</h4>
              <div className="space-y-1 max-h-60 overflow-y-auto">
                {matches.map(m => (
                  <MatchRow key={m.id} match={m} tournament={tournament} participants={participants || []} teams={teams || []} />
                ))}
              </div>
            </div>
          )}

          {/* Fitness scoring */}
          {tournament.format === 'fitness' && expanded && <FitnessScoring tournamentId={tournament.id} participants={participants || []} />}

          {/* Placements */}
          {tournament.format !== 'fitness' && <PlacementManager tournamentId={tournament.id} format={tournament.format} participants={participants || []} teams={teams || []} />}
        </div>
      )}
    </div>
  );
};

const MatchRow: React.FC<{ match: any; tournament: Tournament; participants: any[]; teams: any[] }> = ({ match, tournament, participants, teams }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [scoreA, setScoreA] = useState(match.score_a || '');
  const [scoreB, setScoreB] = useState(match.score_b || '');

  const getName = (id: string | null) => {
    if (!id) return '—';
    const p = participants.find(x => x.id === id);
    if (p) return t((p as any).profiles?.full_name_ar || '', (p as any).profiles?.full_name_en || '');
    const tm = teams.find(x => x.id === id);
    if (tm) return tm.name;
    return '?';
  };

  const updateMut = useMutation({
    mutationFn: async (winnerId: string | null) => {
      const { error } = await supabase.from('tournament_matches').update({
        score_a: scoreA, score_b: scoreB, winner_id: winnerId, status: winnerId ? 'completed' : 'in_progress',
      }).eq('id', match.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin_t_matches', tournament.id] }),
  });

  const clearWinnerMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('tournament_matches').update({
        winner_id: null, status: 'pending',
      }).eq('id', match.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_t_matches', tournament.id] });
      toast.success(t('تم التراجع', 'Winner cleared'));
    },
  });

  return (
    <div className="bg-muted/20 rounded-lg px-2 py-1.5 text-xs">
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
        {t(`جولة ${match.round}`, `R${match.round}`)} · #{match.match_order}
        <span className={`ml-auto font-bold ${match.status === 'completed' ? 'text-accent-foreground' : ''}`}>{match.status}</span>
        {match.winner_id && (
          <button
            onClick={() => clearWinnerMut.mutate()}
            className="text-destructive hover:underline font-bold ml-1"
            title={t('تراجع', 'Undo')}
          >
            {t('تراجع', 'Undo')}
          </button>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button onClick={() => updateMut.mutate(match.participant_a_id)} className={`flex-1 text-left px-1 py-0.5 rounded text-[11px] truncate ${match.winner_id === match.participant_a_id ? 'bg-primary/10 font-bold text-primary' : 'hover:bg-muted/50'}`}>
          {getName(match.participant_a_id)}
        </button>
        <Input value={scoreA} onChange={e => setScoreA(e.target.value)} className="w-10 h-5 text-[10px] text-center p-0" />
        <span className="text-muted-foreground text-[10px]">:</span>
        <Input value={scoreB} onChange={e => setScoreB(e.target.value)} className="w-10 h-5 text-[10px] text-center p-0" />
        <button onClick={() => updateMut.mutate(match.participant_b_id)} className={`flex-1 text-right px-1 py-0.5 rounded text-[11px] truncate ${match.winner_id === match.participant_b_id ? 'bg-primary/10 font-bold text-primary' : 'hover:bg-muted/50'}`}>
          {getName(match.participant_b_id)}
        </button>
      </div>
    </div>
  );
};

const FitnessScoring: React.FC<{ tournamentId: string; participants: any[] }> = ({ tournamentId, participants }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [scores, setScores] = useState<Record<string, string>>({});

  const { data: existingResults } = useQuery({
    queryKey: ['admin_fitness_results', tournamentId],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_results').select('*').eq('tournament_id', tournamentId);
      if (error) throw error;
      return data;
    },
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      await supabase.from('tournament_results').delete().eq('tournament_id', tournamentId);
      const entries = participants.map(p => ({
        id: p.id,
        score: scores[p.id] || existingResults?.find(r => r.participant_id === p.id)?.score || '0',
      })).sort((a, b) => parseFloat(b.score) - parseFloat(a.score));
      const inserts = entries.map((e, i) => ({
        tournament_id: tournamentId,
        participant_id: e.id,
        participant_type: 'player',
        placement: i + 1,
        score: e.score,
      }));
      if (inserts.length > 0) {
        const { error } = await supabase.from('tournament_results').insert(inserts);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_fitness_results', tournamentId] });
      toast.success(t('تم حفظ النتائج', 'Results saved'));
    },
  });

  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-bold">{t('نتائج اللياقة', 'Fitness Scores')}</h4>
      {participants.map(p => (
        <div key={p.id} className="flex items-center gap-2 text-[11px]">
          <span className="flex-1 truncate">{t((p as any).profiles?.full_name_ar || '', (p as any).profiles?.full_name_en || '')}</span>
          <Input
            value={scores[p.id] ?? existingResults?.find(r => r.participant_id === p.id)?.score ?? ''}
            onChange={e => setScores(s => ({ ...s, [p.id]: e.target.value }))}
            className="w-16 h-5 text-[10px] text-center"
            placeholder="0"
          />
        </div>
      ))}
      <Button size="sm" onClick={() => saveMut.mutate()} className="text-xs w-full">
        <Save className="w-3.5 h-3.5 mr-1" />{t('احفظ وصنّف', 'Save & Rank')}
      </Button>
    </div>
  );
};

const PlacementManager: React.FC<{ tournamentId: string; format: string; participants: any[]; teams: any[] }> = ({ tournamentId, format, participants, teams }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [placements, setPlacements] = useState<{ id: string; placement: number }[]>([]);

  const entities = format === 'team'
    ? teams.map(tm => ({ id: tm.id, name: tm.name, type: 'team' }))
    : participants.map(p => ({ id: p.id, name: t((p as any).profiles?.full_name_ar || '', (p as any).profiles?.full_name_en || ''), type: 'player' }));

  const saveMut = useMutation({
    mutationFn: async () => {
      await supabase.from('tournament_results').delete().eq('tournament_id', tournamentId);
      const inserts = placements.filter(p => p.placement > 0).map(p => ({
        tournament_id: tournamentId,
        participant_id: p.id,
        participant_type: format === 'team' ? 'team' : 'player',
        placement: p.placement,
      }));
      if (inserts.length > 0) {
        const { error } = await supabase.from('tournament_results').insert(inserts);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament_results'] });
      toast.success(t('تم حفظ المراكز', 'Placements saved'));
    },
  });

  if (entities.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-bold">{t('تحديد المراكز', 'Set Placements')}</h4>
      {entities.map(e => {
        const p = placements.find(x => x.id === e.id);
        return (
          <div key={e.id} className="flex items-center gap-2 text-[11px]">
            <span className="flex-1 truncate">{e.name}</span>
            <Input
              type="number"
              min={0}
              value={p?.placement || ''}
              onChange={ev => {
                const val = parseInt(ev.target.value) || 0;
                setPlacements(prev => [...prev.filter(x => x.id !== e.id), { id: e.id, placement: val }]);
              }}
              className="w-12 h-5 text-[10px] text-center"
              placeholder="#"
            />
          </div>
        );
      })}
      <Button size="sm" onClick={() => saveMut.mutate()} className="text-xs w-full">
        <Medal className="w-3.5 h-3.5 mr-1" />{t('احفظ المراكز', 'Save')}
      </Button>
    </div>
  );
};

export default AdminTournaments;
