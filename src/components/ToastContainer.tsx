import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/hr';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
            ? AlertCircle
            : Info;
        const accentColor =
          toast.type === 'success'
            ? 'text-[#42E6A4]'
            : toast.type === 'error'
            ? 'text-[#FF4FA3]'
            : 'text-[#21D4FD]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto glass-panel neon-border-card rounded-xl p-3.5 flex items-start gap-3 transition-all duration-200"
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${accentColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#090D1F] dark:text-[#F7F8FF] leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] mt-1 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
