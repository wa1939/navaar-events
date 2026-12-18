import PageHead from '@/components/PageHead';
import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { Camera, ImagePlus, Trash2, X, Loader2, Download, Share2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

const MemoriesPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const imageStageRef = useRef<HTMLDivElement>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [viewPhoto, setViewPhoto] = useState<any>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  const { data: photos, isLoading } = useQuery({
    queryKey: ['event_photos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_photos')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Generate signed URLs (bucket is private)
  useEffect(() => {
    if (!photos || photos.length === 0) return;
    const paths = photos.map((p: any) => p.storage_path).filter((p: string) => !signedUrls[p]);
    if (paths.length === 0) return;
    supabase.storage.from('event-photos').createSignedUrls(paths, 3600).then(({ data, error }) => {
      if (error) { console.error('Sign URL error:', error); return; }
      if (!data) return;
      setSignedUrls(prev => {
        const next = { ...prev };
        data.forEach((d: any) => { if (d.signedUrl && d.path) next[d.path] = d.signedUrl; });
        return next;
      });
    });
  }, [photos]);

  const retriedRef = useRef<Set<string>>(new Set());
  const refreshSignedUrl = async (path: string) => {
    if (retriedRef.current.has(path)) return;
    retriedRef.current.add(path);
    const { data } = await supabase.storage.from('event-photos').createSignedUrl(path, 3600);
    if (data?.signedUrl) {
      setSignedUrls(prev => ({ ...prev, [path]: `${data.signedUrl}&t=${Date.now()}` }));
    }
  };

  // Realtime: auto-refresh when new photos are added
  useEffect(() => {
    const channel = supabase
      .channel('event_photos_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_photos' }, () => {
        qc.invalidateQueries({ queryKey: ['event_photos'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  const handleUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('event-photos')
        .upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase.from('event_photos').insert({
        user_id: user.id,
        storage_path: path,
        caption: caption || null,
      });
      if (insertError) throw insertError;

      setCaption('');
      qc.invalidateQueries({ queryKey: ['event_photos'] });
      toast.success(t('تم رفع الصورة!', 'Photo uploaded!'));
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
    }
    setUploading(false);
  };

  const deleteMutation = useMutation({
    mutationFn: async (photo: any) => {
      await supabase.storage.from('event-photos').remove([photo.storage_path]);
      const { error } = await supabase.from('event_photos').delete().eq('id', photo.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event_photos'] });
      setViewPhoto(null);
      toast.success(t('تم حذف الصورة', 'Photo deleted'));
    },
  });

  const getPublicUrl = (path: string) => signedUrls[path] || '';

  const resetViewer = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  };

  const closeViewer = () => {
    resetViewer();
    setViewPhoto(null);
  };

  const zoomIn = () => setZoom((value) => Math.min(value + 0.5, 4));
  const zoomOut = () => setZoom((value) => {
    const next = Math.max(value - 0.5, 1);
    if (next === 1) setPan({ x: 0, y: 0 });
    return next;
  });

  const handleWheelZoom = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.deltaY < 0) {
      zoomIn();
      return;
    }
    zoomOut();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLImageElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX - pan.x,
      y: event.clientY - pan.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || zoom <= 1) return;
    setPan({
      x: event.clientX - dragStartRef.current.x,
      y: event.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = () => setIsDragging(false);

  const downloadPhoto = async () => {
    if (!viewPhoto) return;
    const url = getPublicUrl(viewPhoto.storage_path);
    if (!url) return;

    const link = document.createElement('a');
    link.href = url;
    link.download = `${viewPhoto.caption || 'event-photo'}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const sharePhoto = async () => {
    if (!viewPhoto) return;
    const url = getPublicUrl(viewPhoto.storage_path);
    if (!url) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: viewPhoto.caption || t('صورة من الفعالية', 'Event photo'),
          text: viewPhoto.caption || t('صورة من الفعالية', 'Event photo'),
          url,
        });
        return;
      }

      await navigator.clipboard.writeText(url);
      toast.success(t('تم نسخ رابط الصورة', 'Photo link copied'));
    } catch (error) {
      toast.error(t('تعذر مشاركة الصورة', 'Unable to share photo'));
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir}>
      <PageHead eyebrow={t('المجتمع','Community')} title={t('ألبوم الصور','Shared gallery')} lead={t('أضف لقطة من يومك','Post a photo from your day')}/>

      <div className="px-4 -mt-4 space-y-4">
        {/* Upload card */}
        {user && (
          <div className="bg-card rounded-2xl p-4 shadow-elevated border border-primary/20 space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = '';
              }}
            />
            <input
              type="text"
              placeholder={t('أضف وصف...', 'Add caption...')}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full bg-muted rounded-xl px-3 py-2 text-sm border-0 outline-none"
            />
            <div className="flex gap-2">
              <Button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex-1 bg-wine text-primary-foreground"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Camera className="w-4 h-4 mr-1" />
                )}
                {uploading ? t('جارٍ الرفع...', 'Uploading...') : t('التقط صورة', 'Take Photo')}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = 'image/*';
                  input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) handleUpload(file);
                  };
                  input.click();
                }}
                disabled={uploading}
              >
                <ImagePlus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Photo grid */}
        {isLoading && (
          <div className="text-center py-8">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {photos?.map((photo: any) => {
            const url = getPublicUrl(photo.storage_path);
            return (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative aspect-square rounded-xl overflow-hidden cursor-pointer group bg-muted"
                onClick={() => url && setViewPhoto(photo)}
              >
                {url ? (
                  <img
                    src={url}
                    alt={photo.caption || 'Event photo'}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={() => refreshSignedUrl(photo.storage_path)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-primary/50" />
                  </div>
                )}
                {photo.caption && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                    <p className="text-white text-[10px] truncate">{photo.caption}</p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {photos?.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <Camera className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">{t('لا توجد صور بعد. كن أول من يشارك!', 'No photos yet. Be the first to share!')}</p>
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {viewPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex flex-col p-4"
            onClick={closeViewer}
          >
            <div className="absolute left-4 right-4 z-10 flex items-center justify-between gap-2" style={{ top: 'max(env(safe-area-inset-top, 0px), 16px)' }}>
              <div className="flex items-center gap-2">
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); zoomOut(); }}>
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); zoomIn(); }}>
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); resetViewer(); }}>
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); downloadPhoto(); }}>
                  <Download className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); sharePhoto(); }}>
                  <Share2 className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="secondary" className="h-10 w-10" onClick={(e) => { e.stopPropagation(); closeViewer(); }}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div
              ref={imageStageRef}
              className="flex-1 flex items-center justify-center pt-16 pb-6 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              onWheel={handleWheelZoom}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              <img
                src={getPublicUrl(viewPhoto.storage_path)}
                alt={viewPhoto.caption || ''}
                className="max-w-full max-h-full rounded-xl object-contain select-none touch-none"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transition: isDragging ? 'none' : 'transform 0.2s ease',
                  cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                }}
                onPointerDown={handlePointerDown}
                onDoubleClick={() => (zoom > 1 ? resetViewer() : setZoom(2))}
                draggable={false}
              />
            </div>

            <div className="mx-auto w-full max-w-2xl text-center" onClick={(e) => e.stopPropagation()}>
              {viewPhoto.caption && (
                <p className="text-white text-sm mt-3">{viewPhoto.caption}</p>
              )}
              <p className="text-white/50 text-xs mt-1">
                {viewPhoto.profiles?.full_name_en || ''} • {new Date(viewPhoto.created_at).toLocaleDateString()}
              </p>
              {viewPhoto.user_id === user?.id && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="mt-3"
                  onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(viewPhoto); }}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> {t('حذف', 'Delete')}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default MemoriesPage;
