import { useUIStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';

export function ToastViewport() {
  const toasts = useUIStore((s) => s.toasts);
  const remove = useUIStore((s) => s.removeToast);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => remove(t.id)}
          className={cn(
            'pointer-events-auto cursor-pointer rounded-lg px-4 py-2 text-sm font-medium shadow-lg',
            t.type === 'success' && 'bg-emerald-600 text-white',
            t.type === 'error' && 'bg-rose-600 text-white',
            t.type === 'info' && 'bg-brand-600 text-white'
          )}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
