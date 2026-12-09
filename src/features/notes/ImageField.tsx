import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Id } from '@/domain/types';
import { useMediaUrl } from '@/data/hooks';
import { saveMedia } from '@/data/repositories/media';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_INPUT_BYTES, resizeImage } from '@/platform/image';
import { Button } from '@/shared/ui/Button';
import { toast } from '@/shared/ui/toastStore';

export function ImageField({ imageId, onChange }: { imageId: Id; onChange: (id: Id) => void }) {
  const { t } = useTranslation();
  const url = useMediaUrl(imageId || undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_INPUT_BYTES) {
      toast.error(t('notes.image.tooLarge'));
      return;
    }
    setBusy(true);
    try {
      const blob = await resizeImage(file);
      const media = await saveMedia(blob, 'image');
      onChange(media.id);
    } catch {
      toast.error(t('notes.image.failed'));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{t('notes.fields.image')}</span>
      {url ? (
        <div className="flex items-end gap-3">
          <img
            src={url}
            alt={t('notes.image.preview')}
            className="border-line max-h-40 rounded-xl border object-contain"
          />
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 aria-hidden className="size-4" />}
            onClick={() => onChange('')}
          >
            {t('notes.image.remove')}
          </Button>
        </div>
      ) : (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            className="sr-only"
            id="note-image"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <Button
            icon={<ImagePlus aria-hidden className="size-5" />}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? t('common.loading') : t('notes.image.add')}
          </Button>
        </div>
      )}
    </div>
  );
}
