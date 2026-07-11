import { Loader2 } from "lucide-react";

export const LoadingButton = ({ loading, icon: Icon, children, className = "", ...props }) => (
  <button
    className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-4 py-2 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    disabled={loading || props.disabled}
    {...props}
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
    <span>{children}</span>
  </button>
);
