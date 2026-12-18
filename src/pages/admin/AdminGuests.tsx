import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Users, Mail, Search, UserPlus, CheckCircle2, Clock, X } from 'lucide-react';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';

type FilterType = 'all' | 'activated' | 'pending' | 'no_room';

const AdminGuests: React.FC = () => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = (searchParams.get('filter') as FilterType) || 'all';
  const setFilter = (f: FilterType) => {
    if (f === 'all') setSearchParams({});
    else setSearchParams({ filter: f });
  };
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteNameAr, setInviteNameAr] = useState('');
  const [inviteNameEn, setInviteNameEn] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [inviting, setInviting] = useState(false);

  const { data: guests, refetch } = useQuery({
    queryKey: ['admin_guests'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = guests?.filter(g => {
    if (filter === 'activated' && !g.activated_at) return false;
    if (filter === 'pending' && g.activated_at) return false;
    if (filter === 'no_room' && g.room_number) return false;
    if (!search) return true;
    return (
      g.full_name_en?.toLowerCase().includes(search.toLowerCase()) ||
      g.full_name_ar?.includes(search) ||
      g.email.toLowerCase().includes(search.toLowerCase())
    );
  });

  const filterLabels: Record<FilterType, { ar: string; en: string }> = {
    all: { ar: 'الكل', en: 'All' },
    activated: { ar: 'المفعّلون', en: 'Activated' },
    pending: { ar: 'في الانتظار', en: 'Pending' },
    no_room: { ar: 'دون مساحة مخصصة', en: 'No space assigned' },
  };

  const handleInvite = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    try {
      const { error } = await supabase.functions.invoke('invite-guest', {
        body: { email: inviteEmail, fullNameAr: inviteNameAr, fullNameEn: inviteNameEn },
      });
      if (error) throw error;
      toast.success(t('تم إرسال الدعوة', 'Invitation sent'));
      setInviteEmail('');
      setInviteNameAr('');
      setInviteNameEn('');
      setShowInvite(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || 'Failed to invite');
    }
    setInviting(false);
  };

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{t('الضيوف', 'Guests')}</h1>
            <p className="text-sm text-muted-foreground">{filtered?.length || 0} {t('ضيف', 'guests')}</p>
          </div>
          <Button onClick={() => setShowInvite(!showInvite)} size="sm" className="bg-wine text-primary-foreground">
            <UserPlus className="w-4 h-4 mr-1" />
            {t('دعوة', 'Invite')}
          </Button>
        </div>

        {showInvite && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="bg-card rounded-2xl p-4 border border-border shadow-card space-y-3">
            <h3 className="font-bold text-sm">{t('دعوة ضيف جديد', 'Invite New Guest')}</h3>
            <Input placeholder={t('البريد الإلكتروني', 'Email')} value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('الاسم بالعربية', 'Name (Arabic)')} value={inviteNameAr} onChange={e => setInviteNameAr(e.target.value)} />
              <Input placeholder={t('الاسم بالإنجليزية', 'Name (English)')} value={inviteNameEn} onChange={e => setInviteNameEn(e.target.value)} />
            </div>
            <Button onClick={handleInvite} disabled={inviting || !inviteEmail} className="w-full">
              {inviting ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال الدعوة', 'Send Invitation')}
            </Button>
          </motion.div>
        )}

        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input placeholder={t('بحث...', 'Search...')} value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(filterLabels) as FilterType[]).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'
              }`}
            >
              {t(filterLabels[f].ar, filterLabels[f].en)}
              {filter === f && f !== 'all' && <X className="w-3 h-3" />}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filtered?.map(guest => (
            <div key={guest.id} className="bg-card rounded-xl p-3 border border-border shadow-card flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{guest.full_name_en || guest.full_name_ar || guest.email}</p>
                <p className="text-xs text-muted-foreground truncate">{guest.email}</p>
              </div>
              <div className="flex items-center gap-1">
                {guest.activated_at ? (
                  <span className="flex items-center gap-1 text-xs text-green-600">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('مفعّل', 'Active')}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    {t('في الانتظار', 'Pending')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminGuests;
