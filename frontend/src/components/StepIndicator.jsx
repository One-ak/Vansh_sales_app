import { CheckCircle } from "lucide-react";

export const StepIndicator = ({ steps, active }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {steps.map((step, index) => {
      const complete = index < active;
      const selected = index === active;

      return (
        <div
          key={step}
          className={`flex min-h-12 items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${
            selected
              ? "border-brand-600 bg-brand-50 text-brand-700"
              : complete
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-500"
          }`}
        >
          {complete ? <CheckCircle className="h-4 w-4" /> : <span className="grid h-5 w-5 place-items-center rounded-full bg-current text-[10px] text-white">{index + 1}</span>}
          <span className="truncate">{step}</span>
        </div>
      );
    })}
  </div>
);
