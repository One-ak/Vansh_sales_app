export const StatusBadge = ({ status }) => {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    pending_approval: "bg-amber-50 text-amber-700 border-amber-200",
    planned: "bg-sky-50 text-sky-700 border-sky-200",
    cancelled: "bg-rose-50 text-rose-700 border-rose-200",
    in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
    submitted: "bg-indigo-50 text-indigo-700 border-indigo-200"
  };

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[status] || styles.pending}`}>
      {(status || "unknown").replace("_", " ")}
    </span>
  );
};
