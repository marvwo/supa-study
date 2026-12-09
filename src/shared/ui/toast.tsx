import { useToasts } from './toastStore';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

const icons = { success: CheckCircle2, info: Info, error: TriangleAlert };

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  const { t } = useTranslation();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-3 md:bottom-6"
    >
      {toasts.map((item) => {
        const Icon = icons[item.tone];
        return (
          <div
            key={item.id}
            role={item.tone === 'error' ? 'alert' : 'status'}
            className={cn(
              'card animate-rise pointer-events-auto flex w-full max-w-md items-center gap-3 py-2 pr-2 pl-4',
              item.tone === 'error' && 'border-bad',
            )}
          >
            <Icon
              aria-hidden
              className={cn(
                'size-5 shrink-0',
                item.tone === 'success' && 'text-good',
                item.tone === 'info' && 'text-accent',
                item.tone === 'error' && 'text-bad',
              )}
            />
            <p className="flex-1 text-sm font-medium">{item.message}</p>
            {item.action && (
              <button
                type="button"
                className="text-accent hover:bg-sunken min-h-11 rounded-lg px-3 text-sm font-bold"
                onClick={() => {
                  item.action?.run();
                  dismiss(item.id);
                }}
              >
                {item.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label={t('common.close')}
              className="text-ink-faint hover:bg-sunken inline-flex size-11 items-center justify-center rounded-lg"
              onClick={() => dismiss(item.id)}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
