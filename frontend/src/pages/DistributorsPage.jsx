import { Building2, LocateFixed, Plus, RefreshCw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LeafletMap } from "../components/LeafletMap.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { useGeolocation } from "../hooks/useGeolocation.js";
import { api } from "../services/api.js";

const initialForm = {
  name: "",
  address: "",
  contactName: "",
  phone: "",
  email: "",
  notes: ""
};

export const DistributorsPage = () => {
  const [distributors, setDistributors] = useState([]);
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [location, setLocation] = useState(null);
  const [assignedSalesmen, setAssignedSalesmen] = useState([]);
  const [assignedTeam, setAssignedTeam] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { capture, loading: locating } = useGeolocation();

  const load = async () => {
    setError("");
    try {
      const [distributorRes, teamRes, userRes] = await Promise.all([
        api.get("/distributors", { params: { search } }),
        api.get("/teams"),
        api.get("/users", { params: { status: "active" } })
      ]);
      setDistributors(distributorRes.data.distributors);
      setTeams(teamRes.data.teams);
      setUsers(userRes.data.users);
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveDistributor = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/distributors", {
        name: form.name,
        address: form.address,
        contact: {
          name: form.contactName,
          phone: form.phone,
          email: form.email
        },
        notes: form.notes,
        location,
        assignedTeam: assignedTeam || undefined,
        assignedSalesmen
      });
      setForm(initialForm);
      setLocation(null);
      setAssignedSalesmen([]);
      setAssignedTeam("");
      setSuccess("Distributor saved.");
      await load();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleSalesman = (id) => {
    setAssignedSalesmen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Distributors</h2>
          <p className="text-sm text-slate-500">Maintain distributor contacts, GPS coordinates, visit history, orders, and payments.</p>
        </div>
        <LoadingButton icon={RefreshCw} onClick={load} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Refresh
        </LoadingButton>
      </div>

      <ErrorBanner message={error} />
      <ErrorBanner message={success} type="success" />

      <section className="grid gap-4 xl:grid-cols-[.8fr_1.2fr]">
        <form onSubmit={saveDistributor} className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Save Distributor</h3>
          </div>

          <div className="space-y-3">
            <FormField label="Name">
              <input className={inputClass} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            </FormField>
            <FormField label="Address">
              <textarea className={inputClass} rows={3} value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} required />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Contact name">
                <input className={inputClass} value={form.contactName} onChange={(event) => setForm((current) => ({ ...current, contactName: event.target.value }))} />
              </FormField>
              <FormField label="Phone">
                <input className={inputClass} value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
              </FormField>
            </div>
            <FormField label="Email">
              <input className={inputClass} type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Team">
                <select className={inputClass} value={assignedTeam} onChange={(event) => setAssignedTeam(event.target.value)}>
                  <option value="">Default team</option>
                  {teams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="GPS">
                <LoadingButton type="button" loading={locating} icon={LocateFixed} onClick={async () => setLocation(await capture())} className="w-full bg-slate-100 text-slate-700 hover:bg-slate-200">
                  {location ? "Captured" : "Capture"}
                </LoadingButton>
              </FormField>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">Assign salesmen</p>
              <div className="max-h-36 space-y-2 overflow-auto rounded-md border border-slate-200 p-2">
                {users
                  .filter((user) => user.role === "salesman")
                  .map((user) => (
                    <label key={user._id} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-50">
                      <input type="checkbox" checked={assignedSalesmen.includes(user._id)} onChange={() => toggleSalesman(user._id)} />
                      <span>{user.name} · {user.employeeId}</span>
                    </label>
                  ))}
              </div>
            </div>
            <FormField label="Notes">
              <textarea className={inputClass} rows={2} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            </FormField>
            <LoadingButton loading={loading} icon={Save} className="w-full bg-brand-600 text-white hover:bg-brand-700">
              Save Distributor
            </LoadingButton>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-3 flex gap-2">
              <input className={inputClass} value={search} placeholder="Search name, address, phone" onChange={(event) => setSearch(event.target.value)} />
              <LoadingButton icon={RefreshCw} onClick={load} className="bg-slate-950 text-white hover:bg-slate-800">
                Search
              </LoadingButton>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {distributors.map((distributor) => (
                <article key={distributor._id} className="rounded-md border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-950">{distributor.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">{distributor.address}</p>
                    </div>
                    <Plus className="h-4 w-4 text-slate-400" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-600">{distributor.contact?.phone || "No phone"}</p>
                </article>
              ))}
            </div>
          </div>

          <LeafletMap distributors={distributors} className="h-[430px]" autoCenter={false} />
        </div>
      </section>
    </div>
  );
};
