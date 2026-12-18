import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Trophy, Users, Clock, MapPin, CheckCircle2, UserPlus, Swords, Dumbbell, ChevronDown, ChevronUp, Medal, Crown, X, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Tournament = {
  id: string;
  schedule_item_id: string;
  format: 'solo' | 'team' | '1v1' | 'fitness';
  team_size: number | null;
  registration_open: boolean;
  registration_deadline: string | null;
  allow_free_agent: boolean;
  max_teams: number | null;
  status: 'upcoming' | 'in_progress' | 'completed';
  created_at: string;
  schedule_items: {
    title_ar: string;
    title_en: string;
    desc_ar: string | null;
    desc_en: string | null;
    day_num: number;
    time: string;
    end_time: string | null;
    location: string | null;
  } | null;
};

type Team = { id: string; tournament_id: string; name: string };
type Participant = { id: string; tournament_id: string; user_id: string; team_id: string | null; is_free_agent: boolean; profiles?: { full_name_ar: string | null; full_name_en: string | null; avatar_url: string | null } | null };
type Match = { id: string; tournament_id: string; round: number; match_order: number; participant_a_id: string | null; participant_b_id: string | null; participant_a_type: string; winner_id: string | null; score_a: string | null; score_b: string | null; status: string; scheduled_time: string | null };
type Result = { id: string; tournament_id: string; participant_id: string | null; participant_type: string; placement: number; score: string | null };
type ProfileItem = { id: string; full_name_ar: string | null; full_name_en: string | null; avatar_url: string | null };
type ProfileNameFields = Pick<ProfileItem, 'full_name_ar' | 'full_name_en'>;

const profileName = (profile: ProfileNameFields | null | undefined, t: (ar: string, en: string) => string) => {
  const ar = profile?.full_name_ar?.trim() || profile?.full_name_en?.trim() || '';
  const en = profile?.full_name_en?.trim() || profile?.full_name_ar?.trim() || '';
  return t(ar, en) || ar || en || t('ضيف', 'Guest');
};

const formatIcon = (f: string) => {
  switch (f) {
    case 'team': return <Users className="w-5 h-5" />;
    case '1v1': return <Swords className="w-5 h-5" />;
    case 'fitness': return <Dumbbell className="w-5 h-5" />;
    default: return <Trophy className="w-5 h-5" />;
  }
};

const formatLabel = (f: string, t: (ar: string, en: string) => string) => {
  switch (f) {
    case 'team': return t('فرق', 'Teams');
    case '1v1': return t('فردي 1 ضد 1', '1v1');
    case 'fitness': return t('لياقة', 'Fitness');
    default: return t('فردي', 'Solo');
  }
};

const TournamentTab: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: tournaments, isLoading } = useQuery({
    queryKey: ['tournaments_full'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*, schedule_items(title_ar, title_en, desc_ar, desc_en, day_num, time, end_time, location)')
        .order('created_at');
      if (error) throw error;
      return (data || []) as Tournament[];
    },
  });

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground animate-pulse">{t('جارٍ التحميل...', 'Loading...')}</div>;
  }

  return (
    <div className="px-4 py-4">
      <div className="bg-ochre-soft/10 border-2 border-ochre/20 rounded-2xl p-4 mb-5 flex items-start gap-3">
        <Trophy className="w-6 h-6 text-rust flex-shrink-0" />
        <div>
          <h3 className="font-bold text-sm">{t('المسابقات', 'Competitions')}</h3>
          <p className="text-xs text-muted-foreground mt-1">{t('سجل في البطولات المتاحة وتنافس مع زملائك!', 'Register for available tournaments and compete with your peers!')}</p>
        </div>
      </div>

      <div className="space-y-4">
        {(tournaments || []).map(tournament => (
          <TournamentCard key={tournament.id} tournament={tournament} userId={user?.id} />
        ))}
        {(!tournaments || tournaments.length === 0) && (
          <p className="text-sm text-muted-foreground text-center py-8">{t('لا توجد بطولات حالياً', 'No tournaments available')}</p>
        )}
      </div>
    </div>
  );
};

export const TournamentCard: React.FC<{ tournament: Tournament; userId?: string }> = ({ tournament, userId }) => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [showTeamCreate, setShowTeamCreate] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const si = tournament.schedule_items;
  const maxTeamMembers = tournament.team_size || 5;

  const { data: participants } = useQuery({
    queryKey: ['tournament_participants', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tournament_participants')
        .select('*')
        .eq('tournament_id', tournament.id);
      if (error) throw error;
      const userIds = (data || []).map(p => p.user_id);
      const profilesMap: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await (supabase as any)
          .from('profiles_public')
          .select('id, full_name_ar, full_name_en, avatar_url')
          .in('id', userIds);
        (profiles || []).forEach(p => { profilesMap[p.id] = p; });
      }
      return (data || []).map(p => ({ ...p, profiles: profilesMap[p.user_id] || null })) as Participant[];
    },
  });

  const { data: teams } = useQuery({
    queryKey: ['tournament_teams', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_teams').select('*').eq('tournament_id', tournament.id);
      if (error) throw error;
      return (data || []) as Team[];
    },
  });

  // All profiles for member selection (team tournaments)
  const { data: allProfiles } = useQuery({
    queryKey: ['all_profiles_for_teams'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('profiles_public')
        .select('id, full_name_ar, full_name_en, avatar_url')
        .order('full_name_en');
      if (error) throw error;
      return (data || []) as ProfileItem[];
    },
    enabled: tournament.format === 'team' && showTeamCreate,
  });

  const { data: matches } = useQuery({
    queryKey: ['tournament_matches', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_matches').select('*').eq('tournament_id', tournament.id).order('round').order('match_order');
      if (error) throw error;
      return (data || []) as Match[];
    },
    refetchInterval: expanded ? 10000 : false,
  });

  const { data: results } = useQuery({
    queryKey: ['tournament_results', tournament.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_results').select('*').eq('tournament_id', tournament.id).order('placement');
      if (error) throw error;
      return (data || []) as Result[];
    },
    refetchInterval: expanded ? 10000 : false,
  });

  const myRegistration = participants?.find(p => p.user_id === userId);
  const isRegistered = !!myRegistration;

  const registerMut = useMutation({
    mutationFn: async (opts: { teamId?: string; isFreeAgent: boolean }) => {
      const { error } = await supabase.from('tournament_participants').insert({
        tournament_id: tournament.id,
        user_id: userId!,
        team_id: opts.teamId || null,
        is_free_agent: opts.isFreeAgent,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament_participants', tournament.id] });
      toast.success(t('تم التسجيل!', 'Registered!'));
      setShowTeamCreate(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const unregisterMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('tournament_participants').delete().eq('tournament_id', tournament.id).eq('user_id', userId!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament_participants', tournament.id] });
      toast.success(t('تم إلغاء التسجيل', 'Unregistered'));
    },
  });

  // Create team with selected members — captain picks teammates and they're auto-registered via RPC
  const createTeamMut = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase.rpc as any)('create_team_with_members', {
        p_tournament_id: tournament.id,
        p_team_name: teamName,
        p_member_ids: selectedMembers,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament_participants', tournament.id] });
      qc.invalidateQueries({ queryKey: ['tournament_teams', tournament.id] });
      toast.success(t('تم إنشاء الفريق وتسجيل الأعضاء', 'Team created and members registered'));
      setShowTeamCreate(false);
      setTeamName('');
      setSelectedMembers([]);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const joinTeamMut = useMutation({
    mutationFn: async (teamId: string) => {
      const { error } = await supabase.from('tournament_participants').insert({
        tournament_id: tournament.id,
        user_id: userId!,
        team_id: teamId,
        is_free_agent: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament_participants', tournament.id] });
      toast.success(t('انضممت للفريق!', 'Joined team!'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Switch existing registration to a different team (or leave team to become free agent)
  const switchTeamMut = useMutation({
    mutationFn: async (teamId: string | null) => {
      const { error } = await supabase
        .from('tournament_participants')
        .update({ team_id: teamId, is_free_agent: teamId === null })
        .eq('tournament_id', tournament.id)
        .eq('user_id', userId!);
      if (error) throw error;
    },
    onSuccess: (_d, teamId) => {
      qc.invalidateQueries({ queryKey: ['tournament_participants', tournament.id] });
      toast.success(teamId ? t('تم تغيير الفريق!', 'Switched team!') : t('غادرت الفريق', 'Left team'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deadlinePassed = tournament.registration_deadline ? new Date(tournament.registration_deadline) < new Date() : false;
  const canRegister = tournament.registration_open && !deadlinePassed && !isRegistered;

  const statusBadge = () => {
    const cls = 'text-[10px] font-bold px-2 py-0.5 rounded-full';
    switch (tournament.status) {
      case 'upcoming': return <span className={`${cls} bg-primary/10 text-primary`}>{t('قادمة', 'Upcoming')}</span>;
      case 'in_progress': return <span className={`${cls} bg-accent/50 text-accent-foreground`}>{t('جارية', 'In Progress')}</span>;
      case 'completed': return <span className={`${cls} bg-muted text-muted-foreground`}>{t('انتهت', 'Completed')}</span>;
    }
  };

  const getParticipantName = (pId: string | null) => {
    if (!pId) return '?';
    const p = participants?.find(x => x.id === pId);
    if (p) return profileName(p.profiles, t);
    const tm = teams?.find(x => x.id === pId);
    if (tm) return tm.name;
    return '?';
  };

  // Filter profiles for team member selection
  const alreadyRegisteredIds = new Set(participants?.map(p => p.user_id) || []);
  const availableProfiles = (allProfiles || []).filter(p => {
    if (p.id === userId) return false; // captain is auto-added
    if (alreadyRegisteredIds.has(p.id)) return false; // already in another team
    const name = `${p.full_name_ar || ''} ${p.full_name_en || ''}`.toLowerCase();
    return !memberSearch || name.includes(memberSearch.trim().toLowerCase());
  });

  return (
    <motion.div layout className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      {/* Header */}
      <div className="p-4" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-ochre-soft/10 flex items-center justify-center flex-shrink-0 text-rust">
            {formatIcon(tournament.format)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-ochre-soft/10 text-rust">{formatLabel(tournament.format, t)}</span>
              {statusBadge()}
              {tournament.format === 'team' && tournament.team_size && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">{tournament.team_size}v{tournament.team_size}</span>
              )}
            </div>
            <h3 className="font-bold text-sm">{si ? t(si.title_ar, si.title_en) : t('بطولة', 'Tournament')}</h3>
            {si?.desc_ar && <p className="text-xs text-muted-foreground mt-0.5">{t(si.desc_ar || '', si.desc_en || '')}</p>}
            <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground flex-wrap">
              {si && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{t(`يوم ${si.day_num}`, `Day ${si.day_num}`)} · {si.time}</span>}
              {si?.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{si.location}</span>}
              <span className="flex items-center gap-1"><Users className="w-3 h-3" />{participants?.length || 0} {t('مشارك', 'participants')}</span>
            </div>
          </div>
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">

              {/* Results */}
              {results && results.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-muted-foreground">{t('النتائج', 'Results')}</h4>
                  {results.map(r => (
                    <div key={r.id} className="flex items-center gap-2 bg-muted/50 rounded-xl px-3 py-2">
                      {r.placement === 1 ? <Crown className="w-5 h-5 text-yellow-500" /> : r.placement <= 3 ? <Medal className="w-4 h-4 text-muted-foreground" /> : <span className="text-xs font-bold w-5 text-center">{r.placement}</span>}
                      <span className="text-sm font-semibold flex-1">{getParticipantName(r.participant_id)}</span>
                      {r.score && <span className="text-xs text-muted-foreground">{r.score}</span>}
                    </div>
                  ))}
                </div>
              )}

              {/* Matches / Bracket — visible whenever generated */}
              {matches && matches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-muted-foreground">{t('جدول المباريات', 'Match Schedule')}</h4>
                    <span className="text-[10px] text-rust font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-vermilion animate-pulse" />
                      {t('نتائج مباشرة', 'Live')}
                    </span>
                  </div>
                  {matches.map(m => (
                    <div key={m.id} className={`rounded-xl px-3 py-2 border text-xs ${m.status === 'completed' ? 'bg-muted/30 border-border' : 'bg-card border-primary/20'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">{t(`جولة ${m.round}`, `Round ${m.round}`)} · #{m.match_order}</span>
                        <span className={`text-[10px] font-bold ${m.status === 'completed' ? 'text-accent-foreground' : m.status === 'in_progress' ? 'text-primary' : 'text-muted-foreground'}`}>
                          {m.status === 'completed' ? t('انتهت', 'Done') : m.status === 'in_progress' ? t('جارية', 'Live') : t('قادمة', 'Pending')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`flex-1 font-semibold ${m.winner_id === m.participant_a_id ? 'text-primary' : ''}`}>{getParticipantName(m.participant_a_id)}</span>
                        <span className="text-muted-foreground">{m.score_a || '-'} : {m.score_b || '-'}</span>
                        <span className={`flex-1 text-right font-semibold ${m.winner_id === m.participant_b_id ? 'text-primary' : ''}`}>{getParticipantName(m.participant_b_id)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Teams & Participants */}
              {tournament.format === 'team' && teams && teams.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-muted-foreground">{t('الفرق', 'Teams')}</h4>
                  {teams.map(team => {
                    const members = participants?.filter(p => p.team_id === team.id) || [];
                    const spotsLeft = maxTeamMembers - members.length;
                    const isMyTeam = myRegistration?.team_id === team.id;
                    const canJoinFresh = canRegister && !isRegistered && spotsLeft > 0;
                    const canSwitchHere = isRegistered && !isMyTeam && tournament.registration_open && !deadlinePassed && spotsLeft > 0;
                    return (
                      <div key={team.id} className={`rounded-xl px-3 py-2 ${isMyTeam ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold flex items-center gap-1.5">
                            {team.name}
                            {isMyTeam && <span className="text-[9px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">{t('فريقي', 'My team')}</span>}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{members.length}/{maxTeamMembers} {t('أعضاء', 'members')}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {members.map(m => (
                            <span key={m.id} className="text-[10px] bg-background px-2 py-0.5 rounded-full">
                              {profileName(m.profiles, t)}
                            </span>
                          ))}
                        </div>
                        {canJoinFresh && (
                          <button onClick={() => joinTeamMut.mutate(team.id)} className="text-[10px] text-primary font-bold mt-1.5">
                            {t(`انضم لهذا الفريق (${spotsLeft} مقاعد متبقية)`, `Join this team (${spotsLeft} spots left)`)}
                          </button>
                        )}
                        {canSwitchHere && (
                          <button onClick={() => switchTeamMut.mutate(team.id)} disabled={switchTeamMut.isPending} className="text-[10px] text-rust font-bold mt-1.5">
                            {t(`انتقل لهذا الفريق (${spotsLeft} مقاعد متبقية)`, `Switch to this team (${spotsLeft} spots left)`)}
                          </button>
                        )}
                        {canRegister && !isRegistered && spotsLeft <= 0 && (
                          <span className="text-[10px] text-muted-foreground mt-1">{t('الفريق ممتلئ', 'Team full')}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Participants list (non-team) */}
              {tournament.format !== 'team' && participants && participants.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-muted-foreground">{t('المشاركون', 'Participants')}</h4>
                  <div className="flex flex-wrap gap-1">
                    {participants.map(p => (
                      <span key={p.id} className="text-[10px] bg-muted/50 px-2 py-0.5 rounded-full">
                        {profileName(p.profiles, t)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Free agents */}
              {tournament.format === 'team' && participants && participants.filter(p => p.is_free_agent && !p.team_id).length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-muted-foreground">{t('بدون فريق (سيتم التوزيع عشوائياً)', 'Free Agents (will be assigned randomly)')}</h4>
                  <div className="flex flex-wrap gap-1">
                    {participants.filter(p => p.is_free_agent && !p.team_id).map(p => (
                      <span key={p.id} className="text-[10px] bg-ochre-soft/10 text-rust px-2 py-0.5 rounded-full">
                        {profileName(p.profiles, t)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Registration Actions */}
              {userId && tournament.status === 'upcoming' && (
                <div className="pt-2">
                  {isRegistered ? (
                    <div className="space-y-2">
                      <button onClick={() => unregisterMut.mutate()}
                        className="w-full py-2.5 rounded-xl bg-accent/30 text-accent-foreground text-xs font-bold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />{t('مسجّل — اضغط للإلغاء', 'Registered — Tap to cancel')}
                      </button>
                      {tournament.format === 'team' && myRegistration?.team_id && tournament.registration_open && !deadlinePassed && (
                        <button onClick={() => switchTeamMut.mutate(null)} disabled={switchTeamMut.isPending}
                          className="w-full py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground">
                          {t('غادر الفريق (انضم كلاعب حر)', 'Leave team (become free agent)')}
                        </button>
                      )}
                    </div>
                  ) : canRegister ? (
                    <div className="space-y-2">
                      {(tournament.format === 'solo' || tournament.format === '1v1' || tournament.format === 'fitness') && (
                        <Button onClick={() => registerMut.mutate({ isFreeAgent: false })} className="w-full bg-wine text-primary-foreground text-xs font-bold">
                          <UserPlus className="w-4 h-4 mr-1" /> {t('سجّل الآن', 'Register Now')}
                        </Button>
                      )}
                      {tournament.format === 'team' && (
                        <>
                          {!showTeamCreate ? (
                            <div className="space-y-2">
                              <Button onClick={() => setShowTeamCreate(true)} className="w-full bg-wine text-primary-foreground text-xs font-bold">
                                <Users className="w-4 h-4 mr-1" /> {t(`أنشئ فريق (${maxTeamMembers} لاعبين)`, `Create Team (${maxTeamMembers} players)`)}
                              </Button>
                              {tournament.allow_free_agent && (
                                <Button onClick={() => registerMut.mutate({ isFreeAgent: true })} variant="outline" className="w-full text-xs">
                                  {t('سجّل بدون فريق (توزيع عشوائي)', 'Join as Free Agent (random assignment)')}
                                </Button>
                              )}
                            </div>
                          ) : (
                            <TeamCreationFlow
                              teamName={teamName}
                              setTeamName={setTeamName}
                              selectedMembers={selectedMembers}
                              setSelectedMembers={setSelectedMembers}
                              memberSearch={memberSearch}
                              setMemberSearch={setMemberSearch}
                              availableProfiles={availableProfiles}
                              maxTeamMembers={maxTeamMembers}
                              onCancel={() => { setShowTeamCreate(false); setTeamName(''); setSelectedMembers([]); setMemberSearch(''); }}
                              onCreate={() => createTeamMut.mutate()}
                              isLoading={createTeamMut.isPending}
                              t={t}
                            />
                          )}
                        </>
                      )}
                    </div>
                  ) : !tournament.registration_open || deadlinePassed ? (
                    <p className="text-xs text-muted-foreground text-center py-2">{t('التسجيل مغلق', 'Registration closed')}</p>
                  ) : null}

                  {tournament.registration_deadline && !deadlinePassed && (
                    <p className="text-[10px] text-muted-foreground text-center mt-2">
                      {t('آخر موعد للتسجيل:', 'Deadline:')} {new Date(tournament.registration_deadline).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Team creation with member selection
const TeamCreationFlow: React.FC<{
  teamName: string;
  setTeamName: (v: string) => void;
  selectedMembers: string[];
  setSelectedMembers: (v: string[]) => void;
  memberSearch: string;
  setMemberSearch: (v: string) => void;
  availableProfiles: ProfileItem[];
  maxTeamMembers: number;
  onCancel: () => void;
  onCreate: () => void;
  isLoading: boolean;
  t: (ar: string, en: string) => string;
}> = ({ teamName, setTeamName, selectedMembers, setSelectedMembers, memberSearch, setMemberSearch, availableProfiles, maxTeamMembers, onCancel, onCreate, isLoading, t }) => {
  const remainingSlots = maxTeamMembers - 1 - selectedMembers.length; // -1 for captain

  const toggleMember = (id: string) => {
    if (selectedMembers.includes(id)) {
      setSelectedMembers(selectedMembers.filter(m => m !== id));
    } else if (remainingSlots > 0) {
      setSelectedMembers([...selectedMembers, id]);
    } else {
      toast.error(t('الفريق ممتلئ', 'Team is full'));
    }
  };

  return (
    <div className="bg-muted/30 rounded-2xl p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold">{t('إنشاء فريق جديد', 'Create New Team')}</h4>
        <button onClick={onCancel}><X className="w-4 h-4 text-muted-foreground" /></button>
      </div>

      <Input
        value={teamName}
        onChange={e => setTeamName(e.target.value)}
        placeholder={t('اسم الفريق', 'Team name')}
        className="text-xs h-9"
      />

      <div>
        <p className="text-[10px] text-muted-foreground mb-2">
          {t(`اختر أعضاء فريقك (${remainingSlots} مقاعد متبقية من ${maxTeamMembers - 1})`, `Select teammates (${remainingSlots} of ${maxTeamMembers - 1} spots remaining)`)}
        </p>

        {/* Selected members */}
        {selectedMembers.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {selectedMembers.map(id => {
              const profile = availableProfiles.find(p => p.id === id);
              return (
                <span key={id} onClick={() => toggleMember(id)} className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full cursor-pointer flex items-center gap-1">
                  {profileName(profile, t)}
                  <X className="w-2.5 h-2.5" />
                </span>
              );
            })}
          </div>
        )}

        {/* Search */}
        <div className="relative mb-2">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={memberSearch}
            onChange={e => setMemberSearch(e.target.value)}
            placeholder={t('ابحث عن زميل...', 'Search for a colleague...')}
            className="text-[11px] h-8 pl-7"
          />
        </div>

        {/* Available profiles list */}
        <div className="max-h-32 overflow-y-auto space-y-0.5 rounded-xl">
          {availableProfiles.slice(0, 20).map(p => {
            const isSelected = selectedMembers.includes(p.id);
              const name = profileName(p, t);
            return (
              <button
                key={p.id}
                onClick={() => toggleMember(p.id)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${isSelected ? 'bg-primary/10 text-primary' : 'hover:bg-muted/50'}`}
              >
                <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                    {name[0] || '?'}
                </div>
                  <span className="flex-1 text-start truncate">{name}</span>
                {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <Button onClick={onCreate} disabled={!teamName.trim() || isLoading} className="w-full text-xs bg-wine text-primary-foreground">
        <Users className="w-4 h-4 mr-1" />
        {t(`إنشاء الفريق (${selectedMembers.length + 1}/${maxTeamMembers})`, `Create Team (${selectedMembers.length + 1}/${maxTeamMembers})`)}
      </Button>
    </div>
  );
};

export default TournamentTab;
