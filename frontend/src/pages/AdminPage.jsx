import { CheckCircle, RefreshCw, Save, ShieldCheck, UserPlus, Users, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { api } from "../services/api.js";

const initialUser = {
  employeeId: "",
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "salesman",
  team: "",
  allowancePerKm: ""
};

const initialTeam = {
  name: "",
  code: ""
};

export const AdminPage = () => {
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [pendingClaims, setPendingClaims] = useState([]);
  const [allowanceEdits, setAllowanceEdits] = useState({});
  const [userForm, setUserForm] = useState(initialUser);
  const [teamForm, setTeamForm] = useState(initialTeam);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    setError("");
    const [userRes, teamRes, tadaRes] = await Promise.all([
      api.get("/users", { params: { status: "all" } }),
      api.get("/teams"),
      api.get("/tada", { params: { status: "pending_approval" } })
    ]);
    setUsers(userRes.data.users);
    setTeams(teamRes.data.teams);
    setPendingClaims(tadaRes.data.expenses);
    setAllowanceEdits(
      Object.fromEntries(userRes.data.users.map((user) => [user._id, user.allowancePerKm ?? 0]))
    );
  };

  useEffect(() => {
    load().catch((loadError) => setError(loadError.message));
  }, []);

  const createTeam = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/teams", teamForm);
      setTeamForm(initialTeam);
      setSuccess("Team created.");
      await load();
    } catch (teamError) {
      setError(teamError.message);
    } finally {
      setLoading(false);
    }
  };

  const createUser = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/users", {
        ...userForm,
        team: userForm.team || undefined,
        allowancePerKm: Number(userForm.allowancePerKm) || 0
      });
      setUserForm(initialUser);
      setSuccess("User created.");
      await load();
    } catch (userError) {
      setError(userError.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (user) => {
    setLoading(true);
    try {
      await api.patch(`/users/${user._id}`, { isActive: !user.isActive });
      await load();
    } catch (toggleError) {
      setError(toggleError.message);
    } finally {
      setLoading(false);
    }
  };

  const saveAllowance = async (user) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/users/${user._id}`, { allowancePerKm: Number(allowanceEdits[user._id]) || 0 });
      setSuccess("Allowance per KM updated.");
      await load();
    } catch (allowanceError) {
      setError(allowanceError.message);
    } finally {
      setLoading(false);
    }
  };

  const approveClaim = async (id, status) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/tada/${id}/approval`, { status });
      setSuccess(status === "approved" ? "TA/DA approved." : "TA/DA rejected.");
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
          <h2 className="text-2xl font-bold text-slate-950">Admin Panel</h2>
          <p className="text-sm text-slate-500">Create users, assign roles, organize teams, and manage access.</p>
        </div>
        <LoadingButton icon={RefreshCw} onClick={load} className="bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Refresh
        </LoadingButton>
      </div>

      <ErrorBanner message={error} />
      <ErrorBanner message={success} type="success" />

      <section className="grid gap-4 xl:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-4">
          <form onSubmit={createUser} className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-4 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-brand-700" />
              <h3 className="font-bold text-slate-950">Create User</h3>
            </div>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Employee ID">
                  <input className={inputClass} value={userForm.employeeId} onChange={(event) => setUserForm((current) => ({ ...current, employeeId: event.target.value }))} required />
                </FormField>
                <FormField label="Name">
                  <input className={inputClass} value={userForm.name} onChange={(event) => setUserForm((current) => ({ ...current, name: event.target.value }))} required />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Email">
                  <input className={inputClass} type="email" value={userForm.email} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} />
                </FormField>
                <FormField label="Phone">
                  <input className={inputClass} value={userForm.phone} onChange={(event) => setUserForm((current) => ({ ...current, phone: event.target.value }))} />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Role">
                  <select className={inputClass} value={userForm.role} onChange={(event) => setUserForm((current) => ({ ...current, role: event.target.value }))}>
                    <option value="salesman">Salesman</option>
                    <option value="team_leader">Team Leader</option>
                    <option value="agm">AGM</option>
                    <option value="admin">Admin</option>
                  </select>
                </FormField>
                <FormField label="Team">
                  <select className={inputClass} value={userForm.team} onChange={(event) => setUserForm((current) => ({ ...current, team: event.target.value }))}>
                    <option value="">No team</option>
                    {teams.map((team) => (
                      <option key={team._id} value={team._id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Password">
                  <input className={inputClass} type="password" value={userForm.password} onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))} required />
                </FormField>
                <FormField label="Allowance per KM">
                  <input className={inputClass} type="number" value={userForm.allowancePerKm} onChange={(event) => setUserForm((current) => ({ ...current, allowancePerKm: event.target.value }))} />
                </FormField>
              </div>
              <LoadingButton loading={loading} icon={Save} className="w-full bg-brand-600 text-white hover:bg-brand-700">
                Create User
              </LoadingButton>
            </div>
          </form>

          <form onSubmit={createTeam} className="rounded-md border border-slate-200 bg-white p-4 shadow-panel">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-600" />
              <h3 className="font-bold text-slate-950">Create Team</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_.65fr_auto]">
              <FormField label="Team name">
                <input className={inputClass} value={teamForm.name} onChange={(event) => setTeamForm((current) => ({ ...current, name: event.target.value }))} required />
              </FormField>
              <FormField label="Code">
                <input className={inputClass} value={teamForm.code} onChange={(event) => setTeamForm((current) => ({ ...current, code: event.target.value }))} required />
              </FormField>
              <div className="flex items-end">
                <LoadingButton loading={loading} icon={Save} className="w-full bg-slate-950 text-white hover:bg-slate-800">
                  Save
                </LoadingButton>
              </div>
            </div>
          </form>
        </div>

        <div className="space-y-4">
        <div className="rounded-md border border-slate-200 bg-white shadow-panel">
          <div className="flex items-center gap-2 border-b border-slate-200 p-4">
            <Users className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Users</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {users.map((user) => (
              <article key={user._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-950">{user.name}</h3>
                    <StatusBadge status={user.isActive ? "active" : "cancelled"} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {user.employeeId} · {user.role.replace("_", " ")} · {user.team?.name || "No team"} · ₹{user.allowancePerKm || 0}/km
                  </p>
                </div>
                <div className="grid gap-2 sm:min-w-60 sm:grid-cols-[1fr_auto]">
                  <input
                    className={inputClass}
                    type="number"
                    value={allowanceEdits[user._id] ?? ""}
                    onChange={(event) => setAllowanceEdits((current) => ({ ...current, [user._id]: event.target.value }))}
                    aria-label={`${user.name} allowance per KM`}
                  />
                  <button
                    className="min-h-12 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    onClick={() => saveAllowance(user)}
                    disabled={loading}
                  >
                    Save ₹/km
                  </button>
                  <button
                    className="min-h-12 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:col-span-2"
                    onClick={() => toggleActive(user)}
                    disabled={loading}
                  >
                    {user.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white shadow-panel">
          <div className="flex items-center gap-2 border-b border-slate-200 p-4">
            <Wallet className="h-5 w-5 text-brand-700" />
            <h3 className="font-bold text-slate-950">Pending TA/DA</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {pendingClaims.length ? (
              pendingClaims.map((claim) => (
                <article key={claim._id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-bold text-slate-950">{claim.user?.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {claim.distanceKm || 0} km · ₹{claim.allowancePerKm || 0}/km · Extra ₹{Math.round(claim.extraExpenseTotal || 0).toLocaleString()}
                      </p>
                      <p className="mt-1 text-xl font-bold text-slate-950">Final ₹{Math.round(claim.totalClaim || 0).toLocaleString()}</p>
                    </div>
                    <StatusBadge status={claim.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <LoadingButton loading={loading} icon={CheckCircle} onClick={() => approveClaim(claim._id, "approved")} className="bg-emerald-600 text-white hover:bg-emerald-700">
                      Approve
                    </LoadingButton>
                    <LoadingButton loading={loading} icon={X} onClick={() => approveClaim(claim._id, "rejected")} className="bg-rose-600 text-white hover:bg-rose-700">
                      Reject
                    </LoadingButton>
                  </div>
                </article>
              ))
            ) : (
              <p className="p-4 text-sm text-slate-500">No pending TA/DA requests.</p>
            )}
          </div>
        </div>
        </div>
      </section>
    </div>
  );
};
