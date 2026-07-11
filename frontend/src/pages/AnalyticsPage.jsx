import { BarChart3, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { api } from "../services/api.js";

const maxCount = (items) => Math.max(1, ...items.map((item) => item.count || item.total || 0));

const BarList = ({ title, items, valueKey = "count", labelKey = "_id", currency = false }) => {
  const max = maxCount(items);

  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
      <h3 className="mb-4 font-bold text-slate-950">{title}</h3>
      <div className="space-y-3">
        {items.length ? (
          items.map((item) => {
            const value = item[valueKey] || 0;
            return (
              <div key={item[labelKey] || item._id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-semibold text-slate-700">{item[labelKey] || "Unknown"}</span>
                  <span className="text-slate-500">{currency ? `₹${Math.round(value).toLocaleString()}` : value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(8, (value / max) * 100)}%` }} />
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-slate-500">No data yet.</p>
        )}
      </div>
    </div>
  );
};

export const AnalyticsPage = () => {
  const [analytics, setAnalytics] = useState({ byPurpose: [], byStatus: [], orderTrend: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/dashboard/analytics");
      setAnalytics(data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Sales Analytics</h2>
          <p className="text-sm text-slate-500">Visit mix, completion status, and order trend.</p>
        </div>
        <LoadingButton loading={loading} icon={RefreshCw} onClick={load} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Refresh
        </LoadingButton>
      </div>

      <ErrorBanner message={error} />

      <section className="grid gap-4 xl:grid-cols-3">
        <BarList title="Visit Purpose" items={analytics.byPurpose} />
        <BarList title="Visit Status" items={analytics.byStatus} />
        <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Order Trend</h3>
          </div>
          <div className="space-y-3">
            {analytics.orderTrend.length ? (
              analytics.orderTrend.map((item) => (
                <div key={item._id} className="rounded-md bg-slate-50 p-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-700">{item._id}</span>
                    <span className="text-slate-500">{item.count} orders</span>
                  </div>
                  <p className="mt-1 text-xl font-bold text-slate-950">₹{Math.round(item.total).toLocaleString()}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No order trend yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
