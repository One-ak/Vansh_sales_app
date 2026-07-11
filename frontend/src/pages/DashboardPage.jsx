import { Building2, ClipboardList, MapPin, Package, RefreshCw, Route, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { LeafletMap } from "../components/LeafletMap.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { StatCard } from "../components/StatCard.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { api } from "../services/api.js";

const emptySummary = {
  activeSalesmen: 0,
  visitsToday: 0,
  completedVisits: 0,
  pendingVisits: 0,
  orderValue: 0,
  paymentValue: 0,
  distanceKm: 0
};

export const DashboardPage = () => {
  const [summary, setSummary] = useState(emptySummary);
  const [liveLocations, setLiveLocations] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [summaryRes, liveRes, distributorRes, visitRes] = await Promise.all([
        api.get("/dashboard/summary"),
        api.get("/locations/live"),
        api.get("/distributors"),
        api.get("/visits", { params: { from: new Date().toISOString().slice(0, 10) } })
      ]);
      setSummary(summaryRes.data);
      setLiveLocations(liveRes.data.locations);
      setDistributors(distributorRes.data.distributors);
      setVisits(visitRes.data.visits);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Live Dashboard</h2>
          <p className="text-sm text-slate-500">Active trips, visit status, collections, and field locations.</p>
        </div>
        <LoadingButton loading={loading} icon={RefreshCw} onClick={load} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Refresh
        </LoadingButton>
      </div>

      <ErrorBanner message={error} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active salesmen" value={summary.activeSalesmen} icon={MapPin} helper="Currently punched in" />
        <StatCard label="Visits today" value={summary.visitsToday} icon={ClipboardList} tone="indigo" helper={`${summary.completedVisits} completed`} />
        <StatCard label="Distance" value={`${summary.distanceKm || 0} km`} icon={Route} tone="amber" helper="Odometer and route based" />
        <StatCard label="Payments" value={`₹${Math.round(summary.paymentValue || 0).toLocaleString()}`} icon={Wallet} tone="rose" helper={`Orders ₹${Math.round(summary.orderValue || 0).toLocaleString()}`} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_.6fr]">
        <LeafletMap liveLocations={liveLocations} distributors={distributors} visits={visits} className="h-[520px]" />

        <div className="space-y-4">
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-950">Active Salesmen</h3>
              <MapPin className="h-5 w-5 text-brand-700" />
            </div>
            <div className="max-h-64 space-y-3 overflow-auto pr-1 scrollbar-thin">
              {liveLocations.length ? (
                liveLocations.map((location) => (
                  <div key={location.user?._id || location.timestamp} className="rounded-md border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-950">{location.user?.name || "Salesman"}</p>
                        <p className="text-xs text-slate-500">{location.user?.employeeId}</p>
                      </div>
                      <StatusBadge status={location.isActive ? "active" : "pending"} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{new Date(location.timestamp).toLocaleString()}</p>
                  </div>
                ))
              ) : (
                <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-500">No live pings yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-950">Visit Mix</h3>
              <Package className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md bg-emerald-50 p-3 text-emerald-700">
                <p className="text-xs font-semibold">Completed</p>
                <p className="text-2xl font-bold">{summary.completedVisits}</p>
              </div>
              <div className="rounded-md bg-amber-50 p-3 text-amber-700">
                <p className="text-xs font-semibold">Pending</p>
                <p className="text-2xl font-bold">{summary.pendingVisits}</p>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-950">Distributor Coverage</h3>
              <Building2 className="h-5 w-5 text-slate-700" />
            </div>
            <p className="text-3xl font-bold text-slate-950">{distributors.length}</p>
            <p className="text-sm text-slate-500">Saved locations available on the map.</p>
          </div>
        </div>
      </section>
    </div>
  );
};
