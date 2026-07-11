import { CheckCircle, X } from "lucide-react";

export const Toast = ({ message, type = "success", onClose }) => {
  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md rounded-md border bg-white p-3 shadow-panel">
      <div className="flex items-start gap-3">
        <CheckCircle className={`mt-0.5 h-5 w-5 ${isSuccess ? "text-emerald-600" : "text-rose-600"}`} />
        <p className="flex-1 text-sm font-semibold text-slate-800">{message}</p>
        {onClose ? (
          <button className="rounded-md p-1 text-slate-500" onClick={onClose} aria-label="Close message">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
};
