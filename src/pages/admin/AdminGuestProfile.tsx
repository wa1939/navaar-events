import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Users, Search, Phone, DoorOpen, MapPin, Calendar, ChevronRight, ChevronLeft, MessageSquare, Mail } from 'lucide-react';

const AdminGuestProfile: React.FC = () => {
  const { t, dir } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const { data: guests } = useQuery({
    queryKey: ['admin_guest_profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name_en');
      if (error) throw error;
      return data;
    },
  });

  const { data: guestStatuses } = useQuery({
    queryKey: ['admin_all_statuses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('*, schedule_items(title_en, title_ar, time, end_time, day_num, location)');
      if (error) throw error;
      return data;
    },
  });

  const { data: attendanceLogs } = useQuery({
    queryKey: ['admin_all_attendance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_log')
        .select('*, schedule_items(title_en, title_ar, time, day_num)');
      if (error) throw error;
      return data;
    },
  });

  const filtered = guests?.filter(g =>
    !search ||
    g.full_name_en?.toLowerCase().includes(search.toLowerCase()) ||
    g.full_name_ar?.includes(search) ||
    g.email.toLowerCase().includes(search.toLowerCase())
  );

  const selectedGuest = guests?.find(g => g.id === selectedGuestId);
  const guestActivities = guestStatuses?.filter(s => s.user_id === selectedGuestId) || [];
  const guestAttendance = attendanceLogs?.filter(a => a.user_id === selectedGuestId) || [];

  const goingActivities = guestActivities.filter(a => a.status === 'going');
  const interestedActivities = guestActivities.filter(a => a.status === 'interested');

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold">{t('ملفات المشاركين', 'Guest Profiles')}</h1>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input placeholder={t('بحث...', 'Search...')} value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="flex gap-4">
          {/* Guest list */}
          <div className={`space-y-1.5 ${selectedGuestId ? 'w-1/3 hidden md:block' : 'w-full'}`}>
            {filtered?.map(guest => (
              <button
                key={guest.id}
                onClick={() => setSelectedGuestId(guest.id)}
                className={`w-full text-start rounded-xl p-3 border transition-all flex items-center gap-3 ${
                  selectedGuestId === guest.id ? 'border-primary border-2 bg-primary/5' : 'border-border bg-card shadow-card'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-primary">
                    {(guest.full_name_en || guest.email)[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{guest.full_name_en || guest.email}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{guest.room_number ? `🚪 ${guest.room_number}` : t('دون مساحة مخصصة', 'No space assigned')}</p>
                </div>
                <Chevron className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              </button>
            ))}
          </div>

          {/* Guest detail */}
          {selectedGuest && (
            <div className={`${selectedGuestId ? 'flex-1' : 'hidden'} space-y-4`}>
              {/* Back button on mobile */}
              <button onClick={() => setSelectedGuestId(null)} className="md:hidden text-xs text-primary font-bold flex items-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> {t('رجوع', 'Back')}
              </button>

              {/* Profile card */}
              <div className="bg-card rounded-2xl p-4 border border-border shadow-elevated space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <span className="text-xl font-bold text-primary">
                      {(selectedGuest.full_name_en || selectedGuest.email)[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-base">{selectedGuest.full_name_en}</p>
                    <p className="text-sm text-muted-foreground">{selectedGuest.full_name_ar}</p>
                    <p className="text-xs text-muted-foreground">{selectedGuest.email}</p>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex gap-2">
                  {selectedGuest.phone && (
                    <a href={`tel:+966${selectedGuest.phone.slice(1)}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 font-bold text-xs">
                      <Phone className="w-3.5 h-3.5" /> {t('اتصال', 'Call')}
                    </a>
                  )}
                  <a href={`https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(selectedGuest.email)}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs">
                    <MessageSquare className="w-3.5 h-3.5" /> Teams
                  </a>
                  <a href={`mailto:${selectedGuest.email}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-muted border border-border text-foreground font-bold text-xs">
                    <Mail className="w-3.5 h-3.5" /> Email
                  </a>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-muted/50 rounded-xl p-2.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <DoorOpen className="w-3 h-3" />
                      <span className="text-[10px]">{t('المساحة', 'Space')}</span>
                    </div>
                    <p className="text-sm font-bold">{selectedGuest.room_number || '—'}</p>
                    <p className="text-[10px] text-muted-foreground">{selectedGuest.room_zone || ''}</p>
                  </div>
                  <div className="bg-muted/50 rounded-xl p-2.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Phone className="w-3 h-3" />
                      <span className="text-[10px]">{t('الهاتف', 'Phone')}</span>
                    </div>
                    <p className="text-sm font-bold">{selectedGuest.phone || '—'}</p>
                  </div>
                </div>
              </div>

              {/* Current / upcoming activities */}
              <div className="bg-card rounded-2xl p-4 border border-border shadow-card space-y-2">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  {t('ذاهب إلى', 'Going To')} ({goingActivities.length})
                </h3>
                {goingActivities.length === 0 && (
                  <p className="text-xs text-muted-foreground">{t('لم يسجل حضور لأي نشاط', 'No activities marked')}</p>
                )}
                {goingActivities.map((act: any) => (
                  <div key={act.id} className="flex items-center gap-2 p-2 rounded-lg bg-green-50 border border-green-200">
                    <span className="text-xs font-bold text-primary min-w-[40px]">{act.schedule_items?.time}</span>
                    <span className="text-xs truncate">{act.schedule_items?.title_en}</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">{t(`يوم ${act.schedule_items?.day_num}`, `Day ${act.schedule_items?.day_num}`)}</span>
                  </div>
                ))}
              </div>

              {/* Interested */}
              {interestedActivities.length > 0 && (
                <div className="bg-card rounded-2xl p-4 border border-border shadow-card space-y-2">
                  <h3 className="text-sm font-bold">{t('مهتم بـ', 'Interested In')} ({interestedActivities.length})</h3>
                  {interestedActivities.map((act: any) => (
                    <div key={act.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted">
                      <span className="text-xs font-bold text-primary min-w-[40px]">{act.schedule_items?.time}</span>
                      <span className="text-xs truncate">{act.schedule_items?.title_en}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Attendance history */}
              <div className="bg-card rounded-2xl p-4 border border-border shadow-card space-y-2">
                <h3 className="text-sm font-bold">{t('سجل الحضور', 'Attendance Log')} ({guestAttendance.length})</h3>
                {guestAttendance.length === 0 && (
                  <p className="text-xs text-muted-foreground">{t('لا يوجد سجل حضور', 'No attendance records')}</p>
                )}
                {guestAttendance.map((log: any) => (
                  <div key={log.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted">
                    <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                    <span className="text-xs truncate">{log.schedule_items?.title_en}</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">
                      {new Date(log.checked_in_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminGuestProfile;
