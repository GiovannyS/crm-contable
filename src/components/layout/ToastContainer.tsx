import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useCrm();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles = {
          success: 'border-emerald-200 bg-white text-slate-900',
          error: 'border-rose-200 bg-rose-50 text-rose-900',
          info: 'border-slate-200 bg-white text-slate-900',
        }[toast.type];

        const icon = {
          success: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />,
          error: <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />,
          info: <Info className="h-4 w-4 text-[#0F3D3E] shrink-0" />,
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg animate-toast-in ${styles}`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
