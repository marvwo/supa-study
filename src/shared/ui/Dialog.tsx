import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { IconButton } from './Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Wenn gesetzt, wird der Inhalt als Formular gerendert. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  size?: 'sm' | 'md' | 'lg';
}

/** Modaler Dialog auf Basis von <dialog>: Fokusfalle, Escape und Backdrop kommen vom Browser. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  onSubmit,
  size = 'md',
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const { t } = useTranslation();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const content = (
    <>
      <header className="flex items-start justify-between gap-4 px-5 pt-5">
        <div>
          <h2 id={titleId} className="font-display text-xl font-bold">
            {title}
          </h2>
          {description && (
            <p id={descId} className="text-ink-soft mt-1">
              {description}
            </p>
          )}
        </div>
        <IconButton label={t('common.close')} onClick={onClose} className="-mt-1 -mr-2">
          <X aria-hidden className="size-5" />
        </IconButton>
      </header>
      <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">{children}</div>
      {footer && (
        <footer className="border-line flex flex-wrap justify-end gap-2 border-t px-5 py-3">
          {footer}
        </footer>
      )}
    </>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'border-line bg-surface text-ink open:animate-rise m-auto max-h-[min(90dvh,48rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-(--radius-card) border p-0 shadow-2xl open:flex open:flex-col',
        size === 'sm' && 'max-w-sm',
        size === 'md' && 'max-w-lg',
        size === 'lg' && 'max-w-2xl',
      )}
    >
      {open &&
        (onSubmit ? (
          <form
            className="flex min-h-0 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit(e);
            }}
          >
            {content}
          </form>
        ) : (
          content
        ))}
    </dialog>
  );
}
