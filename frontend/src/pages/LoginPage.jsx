import { Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { appName } from "../services/platform.js";

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ employeeId: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(form.employeeId, form.password);
      navigate("/");
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-100 px-4 py-8 pt-[calc(env(safe-area-inset-top)+2rem)] sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-0 lg:py-0">
      <section className="hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="grid h-12 w-12 place-items-center rounded-md bg-brand-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-8 max-w-xl text-4xl font-bold leading-tight">{appName}</h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            Internal field sales operations with live trips, verified visits, orders, payments, and route history.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {["JWT auth", "Leaflet maps", "Offline sync"].map((item) => (
            <div key={item} className="rounded-md border border-white/10 bg-white/5 p-4 text-sm font-semibold text-slate-200">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center">
        <form onSubmit={onSubmit} className="w-full max-w-md rounded-md border border-slate-200 bg-white p-6 shadow-panel sm:p-8">
          <div className="mb-6">
            <div className="grid h-11 w-11 place-items-center rounded-md bg-brand-50 text-brand-700 lg:hidden">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-normal text-brand-700">{appName}</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-950">Employee Login</h2>
            <p className="mt-2 text-sm text-slate-500">Secure access for field visits, collections, route history, and TA/DA approvals.</p>
          </div>

          <div className="space-y-4">
            <ErrorBanner message={error} />
            <FormField label="Employee ID">
              <input
                className={inputClass}
                value={form.employeeId}
                onChange={(event) => setForm((current) => ({ ...current, employeeId: event.target.value }))}
                autoComplete="username"
                placeholder="ADMIN001"
              />
            </FormField>
            <FormField label="Password">
              <input
                className={inputClass}
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                autoComplete="current-password"
              />
            </FormField>
            <LoadingButton loading={loading} icon={Lock} className="w-full bg-brand-600 text-white hover:bg-brand-700">
              Sign in
            </LoadingButton>
          </div>
        </form>
      </section>
    </div>
  );
};
