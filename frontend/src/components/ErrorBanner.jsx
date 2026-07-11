import { AlertCircle, CheckCircle } from "lucide-react";

export const ErrorBanner = ({ message, type = "error" }) => {
  if (!message) return null;
  const isSuccess = type === "success";

  return (
    <div
      className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
        isSuccess
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-800"
      }`}
    >
      {isSuccess ? <CheckCircle className="mt-0.5 h-4 w-4" /> : <AlertCircle className="mt-0.5 h-4 w-4" />}
      <span>{message}</span>
    </div>
  );
};
