import { CheckCircle, RefreshCw, Save, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";

const initialClaim = {
  distanceKm: "",
  allowancePerKm: "",
  expenses: [{ category: "food", amount: "", note: "" }]
};

export const TadaPage = () => {
  const { user } = useAuth();
  const [claim, setClaim] = useState(initialClaim);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canApprove = ["team_leader", "agm", "admin"].includes(user?.role);

  const load = async () => {
    setError("");
    const { data } = await api.get("/tada");
    setExpenses(data.expenses);
  };

  useEffect(() => {
    load().catch((loadError) => setError(loadError.message));
  }, []);

  useEffect(() => {
    setClaim((current) => ({
      ...current,
      allowancePerKm: current.allowancePerKm || user?.allowancePerKm || ""
    }));
  }, [user?.allowancePerKm]);

  const updateLine = (index, field, value) => {
    const lines = [...claim.expenses];
    lines[index] = { ...lines[index], [field]: value };
    setClaim((current) => ({ ...current, expenses: lines }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/tada", {
        ...claim,
        status: "pending_approval"
      });
      setClaim(initialClaim);
      setSuccess("TA/DA claim submitted.");
      await load();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  const approve = async (id, status) => {
    setLoading(true);
    setError("");

    try {
      await api.patch(`/tada/${id}/approval`, { status });
      await load();
    } catch (approvalError) {
      setError(approvalError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">TA/DA</h2>
          <p className="text-sm text-slate-500">Auto trip claims, extra expenses, and approval tracking.</p>
        </div>
        <LoadingButton icon={RefreshCw} onClick={load} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Refresh
        </LoadingButton>
      </div>

      <ErrorBanner message={error} />
      <ErrorBanner message={success} type="success" />

      <section className="grid gap-4 xl:grid-cols-[.8fr_1.2fr]">
        <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
          <div className="mb-4 flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Submit Claim</h3>
          </div>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Distance KM">
                <input className={inputClass} type="number" value={claim.distanceKm} onChange={(event) => setClaim((current) => ({ ...current, distanceKm: event.target.value }))} />
              </FormField>
              <FormField label="Allowance per KM">
                <input className={inputClass} type="number" value={claim.allowancePerKm} onChange={(event) => setClaim((current) => ({ ...current, allowancePerKm: event.target.value }))} />
              </FormField>
            </div>
            {claim.expenses.map((line, index) => (
              <div key={index} className="grid gap-2 rounded-md border border-slate-200 p-3 sm:grid-cols-[.7fr_.5fr_1fr]">
                <select className={inputClass} value={line.category} onChange={(event) => updateLine(index, "category", event.target.value)}>
                  <option value="fuel">Fuel</option>
                  <option value="food">Food</option>
                  <option value="travel">Travel</option>
                  <option value="lodging">Lodging</option>
                  <option value="parking">Parking</option>
                  <option value="toll">Toll</option>
                  <option value="other">Other</option>
                </select>
                <input className={inputClass} type="number" placeholder="Amount" value={line.amount} onChange={(event) => updateLine(index, "amount", event.target.value)} />
                <input className={inputClass} placeholder="Note" value={line.note} onChange={(event) => updateLine(index, "note", event.target.value)} />
              </div>
            ))}
            <button
              type="button"
              className="min-h-10 rounded-md bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              onClick={() => setClaim((current) => ({ ...current, expenses: [...current.expenses, { category: "other", amount: "", note: "" }] }))}
            >
              Add expense line
            </button>
            <LoadingButton loading={loading} icon={Save} className="w-full bg-brand-600 text-white hover:bg-brand-700">
              Submit Claim
            </LoadingButton>
          </div>
        </form>

        <div className="rounded-md border border-slate-200 bg-white shadow-panel">
          <div className="border-b border-slate-200 p-4">
            <h3 className="font-bold text-slate-950">Claims</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {expenses.map((expense) => (
              <article key={expense._id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-bold text-slate-950">₹{Math.round(expense.totalClaim || 0).toLocaleString()}</h3>
                    <p className="text-sm text-slate-500">
                      {expense.user?.name} · {expense.distanceKm || 0} km · ₹{expense.allowancePerKm || 0}/km
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      KM allowance ₹{Math.round(expense.calculatedAllowance || expense.allowance || 0).toLocaleString()} · Extra ₹{Math.round(expense.extraExpenseTotal || 0).toLocaleString()}
                    </p>
                  </div>
                  <StatusBadge status={expense.status} />
                </div>
                {canApprove && ["submitted", "pending_approval"].includes(expense.status) ? (
                  <div className="mt-3 flex gap-2">
                    <LoadingButton loading={loading} icon={CheckCircle} onClick={() => approve(expense._id, "approved")} className="bg-emerald-600 text-white hover:bg-emerald-700">
                      Approve
                    </LoadingButton>
                    <LoadingButton loading={loading} icon={X} onClick={() => approve(expense._id, "rejected")} className="bg-rose-600 text-white hover:bg-rose-700">
                      Reject
                    </LoadingButton>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
