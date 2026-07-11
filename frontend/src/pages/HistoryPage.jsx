import { Calendar, ClipboardList, FileDown, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LeafletMap } from "../components/LeafletMap.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { api } from "../services/api.js";

const today = new Date().toISOString().slice(0, 10);

export const HistoryPage = () => {
  const [filters, setFilters] = useState({ from: today, to: today, purpose: "", status: "", salesman: "", team: "" });
  const [visits, setVisits] = useState([]);
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [routePoints, setRoutePoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadMeta = async () => {
    const [usersRes, teamsRes] = await Promise.all([api.get("/users"), api.get("/teams")]);
    setUsers(usersRes.data.users);
    setTeams(teamsRes.data.teams);
  };

  const loadVisits = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/visits", {
        params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
      });
      setVisits(data.visits);

      if (data.visits[0]?.trip) {
        const route = await api.get("/locations/route", { params: { tripId: data.visits[0].trip } });
        setRoutePoints(route.data.points);
      } else {
        setRoutePoints([]);
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeta().catch(() => {});
    loadVisits();
  }, []);

  const exportExcel = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/export/visits.xlsx", {
        params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
        responseType: "blob"
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sales-visits-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(exportError.message);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">History</h2>
          <p className="text-sm text-slate-500">Visits, orders, payments, locations, images, and Excel exports.</p>
        </div>
        <div className="flex gap-2">
          <LoadingButton loading={loading} icon={RefreshCw} onClick={loadVisits} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
            Apply
          </LoadingButton>
          <LoadingButton loading={loading} icon={FileDown} onClick={exportExcel} className="bg-slate-950 text-white hover:bg-slate-800">
            Export
          </LoadingButton>
        </div>
      </div>

      <ErrorBanner message={error} />

      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <FormField label="From">
            <input className={inputClass} type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} />
          </FormField>
          <FormField label="To">
            <input className={inputClass} type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} />
          </FormField>
          <FormField label="Visit type">
            <select className={inputClass} value={filters.purpose} onChange={(event) => updateFilter("purpose", event.target.value)}>
              <option value="">All</option>
              <option>New</option>
              <option>Follow-up</option>
              <option>Payment</option>
              <option>Order</option>
            </select>
          </FormField>
          <FormField label="Status">
            <select className={inputClass} value={filters.status} onChange={(event) => updateFilter("status", event.target.value)}>
              <option value="">All</option>
              <option value="planned">Planned</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </FormField>
          <FormField label="Salesman">
            <select className={inputClass} value={filters.salesman} onChange={(event) => updateFilter("salesman", event.target.value)}>
              <option value="">All</option>
              {users.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Team">
            <select className={inputClass} value={filters.team} onChange={(event) => updateFilter("team", event.target.value)}>
              <option value="">All</option>
              {teams.map((team) => (
                <option key={team._id} value={team._id}>
                  {team.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-md border border-slate-200 bg-white shadow-panel">
          <div className="flex items-center gap-2 border-b border-slate-200 p-4">
            <ClipboardList className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Visit Records</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {visits.length ? (
              visits.map((visit) => (
                <article key={visit._id} className="p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-bold text-slate-950">{visit.vendorName}</h3>
                      <p className="text-sm text-slate-500">{visit.address}</p>
                    </div>
                    <StatusBadge status={visit.status} />
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-4">
                    <span>{visit.salesman?.name || "Salesman"}</span>
                    <span>{visit.purpose}</span>
                    <span>{visit.distanceKm || 0} km</span>
                    <span>₹{Math.round((visit.orderAmount || 0) + (visit.paymentAmount || 0)).toLocaleString()}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                    {visit.selfie?.url ? <a className="font-semibold text-brand-700" href={visit.selfie.url} target="_blank">Selfie</a> : null}
                    {visit.orderProof?.url ? <a className="font-semibold text-brand-700" href={visit.orderProof.url} target="_blank">Order proof</a> : null}
                    {visit.paymentProof?.url ? <a className="font-semibold text-brand-700" href={visit.paymentProof.url} target="_blank">Payment proof</a> : null}
                  </div>
                </article>
              ))
            ) : (
              <div className="p-6 text-sm text-slate-500">No visits match the selected filters.</div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <LeafletMap visits={visits} routePoints={routePoints} className="h-[520px]" autoCenter={false} />
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-indigo-600" />
              <h3 className="font-bold text-slate-950">Route Snapshot</h3>
            </div>
            <p className="mt-2 text-sm text-slate-500">{routePoints.length} GPS points loaded for the first matching trip.</p>
          </div>
        </div>
      </section>
    </div>
  );
};
