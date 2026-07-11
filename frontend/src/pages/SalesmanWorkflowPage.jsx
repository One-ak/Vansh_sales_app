import { ArrowRight, Camera, CheckCircle, LocateFixed, Plus, Route, Send, Trash2, UploadCloud, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "../components/ErrorBanner.jsx";
import { FormField, inputClass } from "../components/FormField.jsx";
import { LoadingButton } from "../components/LoadingButton.jsx";
import { StepIndicator } from "../components/StepIndicator.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { Toast } from "../components/Toast.jsx";
import { useGeolocation } from "../hooks/useGeolocation.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { useLocationTracker } from "../hooks/useLocationTracker.js";
import { api } from "../services/api.js";
import { captureImageFile } from "../services/capture.js";
import { enqueueJsonRequest } from "../services/offlineQueue.js";
import { isNativeApp } from "../services/platform.js";

const screens = {
  START_TRIP: "startTrip",
  START_VISIT: "startVisit",
  VISIT_PROGRESS: "visitProgress",
  END_VISIT: "endVisit",
  END_TRIP: "endTrip"
};

const workflowSteps = [
  { id: screens.START_TRIP, label: "Trip" },
  { id: screens.START_VISIT, label: "Visit" },
  { id: screens.VISIT_PROGRESS, label: "Details" },
  { id: screens.END_VISIT, label: "Close" },
  { id: screens.END_TRIP, label: "TA/DA" }
];

const initialDraft = {
  punch: { meterReading: "" },
  start: { distributor: "", vendorName: "", address: "", purpose: "New", notes: "", meterReading: "" },
  progress: {
    products: [{ name: "", quantity: 1, rate: "" }],
    paymentAmount: "",
    paymentMode: "cash",
    paymentReference: "",
    orderNotes: "",
    paymentNotes: ""
  },
  end: { meterReading: "", status: "completed", finalNotes: "" },
  tripEnd: {
    meterReading: "",
    notes: "",
    expenses: [{ category: "food", amount: "", note: "" }]
  }
};

const appendIfPresent = (formData, key, value) => {
  if (value !== undefined && value !== null && value !== "") formData.append(key, value);
};

const compactProducts = (products = []) =>
  products
    .filter((product) => product.name || Number(product.quantity) > 0 || Number(product.rate) > 0)
    .map((product) => ({
      name: product.name,
      quantity: Number(product.quantity) || 0,
      rate: Number(product.rate) || 0
    }));

const compactExpenses = (expenses = []) =>
  expenses
    .filter((expense) => expense.category || Number(expense.amount) > 0 || expense.note)
    .map((expense) => ({
      category: expense.category || "other",
      amount: Number(expense.amount) || 0,
      note: expense.note
    }));

const FieldCard = ({ title, kicker, children, accent = false }) => (
  <section className={`rounded-md border bg-white p-3 shadow-panel sm:p-4 ${accent ? "border-brand-100 ring-1 ring-brand-50" : "border-slate-200"}`}>
    <div className="mb-3">
      {kicker ? <p className="text-xs font-bold uppercase tracking-normal text-brand-700">{kicker}</p> : null}
      <h3 className="text-lg font-bold text-slate-950">{title}</h3>
    </div>
    {children}
  </section>
);

const FileCaptureField = ({ label, file, accept = "image/*", captureName, captureLoading, onCapture, onPick }) => {
  const canCapture = isNativeApp() && accept.startsWith("image/");

  return (
    <div>
      <p className="mb-1 block text-sm font-semibold text-slate-700">{label}</p>
      <div className="grid gap-2">
        {canCapture ? (
          <LoadingButton
            type="button"
            loading={captureLoading}
            icon={Camera}
            onClick={onCapture}
            className="w-full bg-slate-950 text-white hover:bg-slate-800"
          >
            Take Photo
          </LoadingButton>
        ) : null}
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-brand-500 hover:bg-brand-50">
          <UploadCloud className="h-4 w-4" />
          <span>{file ? file.name : canCapture ? "Choose from device" : "Choose file"}</span>
          <input className="sr-only" type="file" accept={accept} onChange={onPick} />
        </label>
        {file ? <p className="text-xs font-semibold text-emerald-700">Ready to upload: {file.name}</p> : null}
      </div>
    </div>
  );
};

export const SalesmanWorkflowPage = () => {
  const [draft, setDraft] = useLocalStorage("sales_tracking_workflow_draft", initialDraft);
  const [activeTrip, setActiveTrip] = useState(null);
  const [tripVisits, setTripVisits] = useState([]);
  const [currentVisit, setCurrentVisit] = useState(null);
  const [distributors, setDistributors] = useState([]);
  const [files, setFiles] = useState({});
  const [capturingFile, setCapturingFile] = useState("");
  const [screen, setScreen] = useState(screens.START_TRIP);
  const [lastLocation, setLastLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const { capture, loading: locating, error: locationError } = useGeolocation();
  const { lastPing, trackingError } = useLocationTracker(activeTrip);

  const completedVisits = useMemo(() => tripVisits.filter((visit) => visit.status !== "in_progress").length, [tripVisits]);
  const activeStepIndex = Math.max(0, workflowSteps.findIndex((step) => step.id === screen));

  const load = async () => {
    const [tripRes, distributorRes] = await Promise.all([api.get("/trips/active"), api.get("/distributors")]);
    const trip = tripRes.data.trip;
    const visits = tripRes.data.visits || [];
    const inProgress = visits.find((visit) => visit.status === "in_progress") || null;

    setActiveTrip(trip);
    setTripVisits(visits);
    setCurrentVisit(inProgress);
    setDistributors(distributorRes.data.distributors);

    if (!trip) setScreen(screens.START_TRIP);
    else if (inProgress) setScreen(screens.VISIT_PROGRESS);
    else setScreen(screens.START_VISIT);
  };

  useEffect(() => {
    load().catch((loadError) => setError(loadError.message));
  }, []);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const setFile = (key, file) => {
    if (!file) return;
    setFiles((current) => ({ ...current, [key]: file }));
  };

  const capturePhoto = async (key, label) => {
    setCapturingFile(key);
    setError("");

    try {
      const file = await captureImageFile(label);
      if (file) {
        setFile(key, file);
        notify(`${label} captured.`);
      }
    } catch (captureError) {
      setError(captureError.message || "Photo capture failed");
    } finally {
      setCapturingFile("");
    }
  };

  const updateDraft = (section, value) => {
    setDraft((current) => ({
      ...current,
      [section]: {
        ...current[section],
        ...value
      }
    }));
  };

  const getLocationOrNull = async () => {
    try {
      const captured = await capture();
      setLastLocation(captured);
      return captured;
    } catch {
      return null;
    }
  };

  const resetVisitDraft = () => {
    setDraft((current) => ({
      ...current,
      start: initialDraft.start,
      progress: initialDraft.progress,
      end: initialDraft.end
    }));
    setFiles({});
  };

  const submitPunchIn = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const captured = lastLocation || (await getLocationOrNull());
      const formData = new FormData();
      if (captured) formData.append("location", JSON.stringify(captured));
      appendIfPresent(formData, "meterReading", draft.punch.meterReading);
      appendIfPresent(formData, "meterImage", files.punchMeter);

      const { data } = await api.post("/trips/punch-in", formData);
      setActiveTrip(data.trip);
      setTripVisits([]);
      setScreen(screens.START_VISIT);
      notify("Trip started. Add your first visit.");
    } catch (submitError) {
      setError(`${submitError.message}. Trip draft is still saved on this phone.`);
    } finally {
      setLoading(false);
    }
  };

  const selectDistributor = (id) => {
    const distributor = distributors.find((item) => item._id === id);
    updateDraft("start", {
      distributor: id,
      vendorName: distributor?.name || "",
      address: distributor?.address || ""
    });
  };

  const submitVisitStart = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!activeTrip?._id) throw new Error("Start a trip before adding visits");
      if (!draft.start.vendorName || !draft.start.address) throw new Error("Vendor name and address are required");

      const captured = lastLocation || (await getLocationOrNull());
      const formData = new FormData();
      if (captured) formData.append("location", JSON.stringify(captured));
      formData.append("trip", activeTrip._id);
      appendIfPresent(formData, "distributor", draft.start.distributor);
      appendIfPresent(formData, "vendorName", draft.start.vendorName);
      appendIfPresent(formData, "address", draft.start.address);
      appendIfPresent(formData, "purpose", draft.start.purpose);
      appendIfPresent(formData, "notes", draft.start.notes);
      appendIfPresent(formData, "meterReading", draft.start.meterReading);
      appendIfPresent(formData, "meterImage", files.visitMeter);
      appendIfPresent(formData, "selfie", files.selfie);

      const { data } = await api.post("/visits/start", formData);
      setCurrentVisit(data.visit);
      setTripVisits((current) => [data.visit, ...current.filter((visit) => visit._id !== data.visit._id)]);
      setScreen(screens.VISIT_PROGRESS);
      notify("Visit started. Add order or payment details.");
    } catch (submitError) {
      setError(`${submitError.message}. Visit start draft is saved locally.`);
    } finally {
      setLoading(false);
    }
  };

  const updateProduct = (index, field, value) => {
    const products = [...draft.progress.products];
    products[index] = { ...products[index], [field]: value };
    updateDraft("progress", { products });
  };

  const addProduct = () => {
    updateDraft("progress", {
      products: [...draft.progress.products, { name: "", quantity: 1, rate: "" }]
    });
  };

  const removeProduct = (index) => {
    const products = draft.progress.products.filter((_product, productIndex) => productIndex !== index);
    updateDraft("progress", { products: products.length ? products : initialDraft.progress.products });
  };

  const submitProgress = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    const payload = {
      products: compactProducts(draft.progress.products),
      paymentAmount: draft.progress.paymentAmount,
      paymentMode: draft.progress.paymentMode,
      paymentReference: draft.progress.paymentReference,
      orderNotes: draft.progress.orderNotes,
      paymentNotes: draft.progress.paymentNotes
    };

    try {
      if (!currentVisit?._id) throw new Error("Start a visit before saving progress");
      if (!payload.products.length && Number(payload.paymentAmount) <= 0 && !files.orderProof && !files.paymentProof) {
        throw new Error("Add products, payment, or proof before saving");
      }

      const formData = new FormData();
      formData.append("products", JSON.stringify(payload.products));
      appendIfPresent(formData, "paymentAmount", payload.paymentAmount);
      appendIfPresent(formData, "paymentMode", payload.paymentMode);
      appendIfPresent(formData, "paymentReference", payload.paymentReference);
      appendIfPresent(formData, "orderNotes", payload.orderNotes);
      appendIfPresent(formData, "paymentNotes", payload.paymentNotes);
      appendIfPresent(formData, "orderProof", files.orderProof);
      appendIfPresent(formData, "paymentProof", files.paymentProof);

      const { data } = await api.patch(`/visits/${currentVisit._id}/progress`, formData);
      setCurrentVisit(data.visit);
      setTripVisits((current) => current.map((visit) => (visit._id === data.visit._id ? data.visit : visit)));
      setScreen(screens.END_VISIT);
      notify("Visit progress saved.");
    } catch (submitError) {
      if (currentVisit?._id && (payload.products.length || Number(payload.paymentAmount) > 0)) {
        await enqueueJsonRequest({ method: "patch", url: `/visits/${currentVisit._id}/progress`, data: payload });
      }
      setError(`${submitError.message}. Draft stayed on this phone and a retry was queued for text data.`);
    } finally {
      setLoading(false);
    }
  };

  const submitVisitEnd = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!currentVisit?._id) throw new Error("No active visit to end");

      const captured = lastLocation || (await getLocationOrNull());
      const formData = new FormData();
      if (captured) formData.append("location", JSON.stringify(captured));
      appendIfPresent(formData, "meterReading", draft.end.meterReading);
      appendIfPresent(formData, "status", draft.end.status);
      appendIfPresent(formData, "finalNotes", draft.end.finalNotes);
      appendIfPresent(formData, "meterImage", files.endMeter);

      const { data } = await api.patch(`/visits/${currentVisit._id}/end`, formData);
      setTripVisits((current) => current.map((visit) => (visit._id === data.visit._id ? data.visit : visit)));
      setCurrentVisit(null);
      resetVisitDraft();
      setScreen(screens.START_VISIT);
      notify("Visit ended. Add another visit or end the trip.");
      await load();
    } catch (submitError) {
      setError(`${submitError.message}. End-visit draft is saved locally.`);
    } finally {
      setLoading(false);
    }
  };

  const updateExpense = (index, field, value) => {
    const expenses = [...draft.tripEnd.expenses];
    expenses[index] = { ...expenses[index], [field]: value };
    updateDraft("tripEnd", { expenses });
  };

  const addExpense = () => {
    updateDraft("tripEnd", {
      expenses: [...draft.tripEnd.expenses, { category: "other", amount: "", note: "" }]
    });
  };

  const removeExpense = (index) => {
    const expenses = draft.tripEnd.expenses.filter((_expense, expenseIndex) => expenseIndex !== index);
    updateDraft("tripEnd", { expenses: expenses.length ? expenses : initialDraft.tripEnd.expenses });
  };

  const endTrip = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!activeTrip?._id) throw new Error("No active trip to end");
      if (currentVisit?.status === "in_progress") throw new Error("End the active visit before ending the trip");

      const captured = lastLocation || (await getLocationOrNull());
      const formData = new FormData();
      if (captured) formData.append("location", JSON.stringify(captured));
      formData.append("meterReading", draft.tripEnd.meterReading || activeTrip?.punchIn?.meterReading || 0);
      appendIfPresent(formData, "notes", draft.tripEnd.notes);
      appendIfPresent(formData, "expenses", JSON.stringify(compactExpenses(draft.tripEnd.expenses)));
      appendIfPresent(formData, "meterImage", files.tripEndMeter);

      const { data } = await api.patch(`/trips/${activeTrip._id}/punch-out`, formData);
      setActiveTrip(null);
      setTripVisits([]);
      setCurrentVisit(null);
      setScreen(screens.START_TRIP);
      setDraft(initialDraft);
      setFiles({});
      notify(`Trip ended. TA/DA pending approval: ₹${Math.round(data.tada?.totalClaim || 0).toLocaleString()}`);
    } catch (tripError) {
      setError(`${tripError.message}. Trip-end draft is still saved.`);
    } finally {
      setLoading(false);
    }
  };

  const visitList = (
    <FieldCard title="Visits in this trip" kicker={`${tripVisits.length} saved`}>
      <div className="space-y-2">
        {tripVisits.length ? (
          tripVisits.map((visit, index) => (
            <article key={visit._id} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-500">Visit {tripVisits.length - index}</p>
                  <h4 className="font-bold text-slate-950">{visit.vendorName}</h4>
                  <p className="text-sm text-slate-500">{visit.purpose} · ₹{Math.round((visit.orderAmount || 0) + (visit.paymentAmount || 0)).toLocaleString()}</p>
                </div>
                <StatusBadge status={visit.status} />
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-500">No visits added yet.</p>
        )}
      </div>
    </FieldCard>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Toast message={toast} onClose={() => setToast("")} />
      <div className="rounded-md bg-slate-950 p-4 text-white shadow-panel">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-normal text-brand-100">Vansh Sales field trip</p>
            <h2 className="mt-1 text-2xl font-bold">Today’s Route</h2>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeTrip ? "bg-emerald-400/15 text-emerald-100" : "bg-white/10 text-slate-200"}`}>
            {activeTrip ? "Active" : "Ready"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-white/10 p-2 ring-1 ring-white/10">
            <p className="text-xs text-slate-300">Trip</p>
            <p className="text-sm font-bold">{activeTrip ? "Active" : "Not started"}</p>
          </div>
          <div className="rounded-md bg-white/10 p-2 ring-1 ring-white/10">
            <p className="text-xs text-slate-300">Visits</p>
            <p className="text-sm font-bold">{completedVisits}/{tripVisits.length}</p>
          </div>
          <div className="rounded-md bg-white/10 p-2 ring-1 ring-white/10">
            <p className="text-xs text-slate-300">GPS</p>
            <p className="text-sm font-bold">{lastPing ? "Live" : lastLocation ? "Ready" : "Pending"}</p>
          </div>
        </div>
      </div>

      <StepIndicator steps={workflowSteps.map((step) => step.label)} active={activeStepIndex} />

      <ErrorBanner message={error || locationError || trackingError} />

      {activeTrip ? visitList : null}

      {screen === screens.START_TRIP ? (
        <FieldCard title="Start Trip" kicker="Step 1" accent>
          <form onSubmit={submitPunchIn} className="space-y-3">
            <FormField label="Start meter reading">
              <input className={inputClass} inputMode="decimal" type="number" value={draft.punch.meterReading} onChange={(event) => updateDraft("punch", { meterReading: event.target.value })} required />
            </FormField>
            <FileCaptureField
              label="Meter photo"
              file={files.punchMeter}
              captureName="start-meter"
              captureLoading={capturingFile === "punchMeter"}
              onCapture={() => capturePhoto("punchMeter", "Start meter")}
              onPick={(event) => setFile("punchMeter", event.target.files[0])}
            />
            <div className="grid gap-2">
              <LoadingButton type="button" loading={locating} icon={LocateFixed} onClick={getLocationOrNull} className="w-full bg-slate-100 text-slate-800">
                Capture GPS
              </LoadingButton>
              <LoadingButton loading={loading} icon={Route} className="w-full bg-brand-600 text-white">
                Start Trip
              </LoadingButton>
            </div>
          </form>
        </FieldCard>
      ) : null}

      {screen === screens.START_VISIT ? (
        <FieldCard title="Add Visit" kicker="One vendor at a time">
          <form onSubmit={submitVisitStart} className="space-y-3">
            <FormField label="Distributor">
              <select className={inputClass} value={draft.start.distributor} onChange={(event) => selectDistributor(event.target.value)}>
                <option value="">New or unassigned vendor</option>
                {distributors.map((distributor) => (
                  <option key={distributor._id} value={distributor._id}>
                    {distributor.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Vendor name">
              <input className={inputClass} value={draft.start.vendorName} onChange={(event) => updateDraft("start", { vendorName: event.target.value })} required />
            </FormField>
            <FormField label="Address">
              <textarea className={inputClass} rows={2} value={draft.start.address} onChange={(event) => updateDraft("start", { address: event.target.value })} required />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Purpose">
                <select className={inputClass} value={draft.start.purpose} onChange={(event) => updateDraft("start", { purpose: event.target.value })}>
                  <option>New</option>
                  <option>Follow-up</option>
                  <option>Payment</option>
                  <option>Order</option>
                </select>
              </FormField>
              <FormField label="Meter">
                <input className={inputClass} inputMode="decimal" type="number" value={draft.start.meterReading} onChange={(event) => updateDraft("start", { meterReading: event.target.value })} />
              </FormField>
            </div>
            <FormField label="Quick notes">
              <textarea className={inputClass} rows={2} value={draft.start.notes} onChange={(event) => updateDraft("start", { notes: event.target.value })} />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <FileCaptureField
                label="Meter photo"
                file={files.visitMeter}
                captureLoading={capturingFile === "visitMeter"}
                onCapture={() => capturePhoto("visitMeter", "Visit meter")}
                onPick={(event) => setFile("visitMeter", event.target.files[0])}
              />
              <FileCaptureField
                label="Selfie"
                file={files.selfie}
                captureLoading={capturingFile === "selfie"}
                onCapture={() => capturePhoto("selfie", "Selfie")}
                onPick={(event) => setFile("selfie", event.target.files[0])}
              />
            </div>
            <LoadingButton loading={loading} icon={ArrowRight} className="w-full bg-brand-600 text-white">
              Start Visit
            </LoadingButton>
            <LoadingButton type="button" loading={loading} icon={CheckCircle} onClick={() => setScreen(screens.END_TRIP)} className="w-full bg-slate-950 text-white" disabled={Boolean(currentVisit)}>
              End Trip
            </LoadingButton>
          </form>
        </FieldCard>
      ) : null}

      {screen === screens.VISIT_PROGRESS ? (
        <FieldCard title="Save Visit Details" kicker={currentVisit?.vendorName}>
          <form onSubmit={submitProgress} className="space-y-3">
            {draft.progress.products.map((product, index) => (
              <div key={index} className="rounded-md border border-slate-200 bg-slate-50 p-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-700">Product {index + 1}</p>
                  <button type="button" className="rounded-md p-2 text-slate-500" onClick={() => removeProduct(index)} aria-label="Remove product">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  <input className={inputClass} placeholder="Product name" value={product.name} onChange={(event) => updateProduct(index, "name", event.target.value)} />
                  <div className="grid grid-cols-2 gap-2">
                    <input className={inputClass} inputMode="decimal" type="number" placeholder="Qty" value={product.quantity} onChange={(event) => updateProduct(index, "quantity", event.target.value)} />
                    <input className={inputClass} inputMode="decimal" type="number" placeholder="Rate" value={product.rate} onChange={(event) => updateProduct(index, "rate", event.target.value)} />
                  </div>
                </div>
              </div>
            ))}
            <LoadingButton type="button" icon={Plus} onClick={addProduct} className="w-full bg-slate-100 text-slate-800">
              Add Product
            </LoadingButton>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Payment">
                <input className={inputClass} inputMode="decimal" type="number" value={draft.progress.paymentAmount} onChange={(event) => updateDraft("progress", { paymentAmount: event.target.value })} />
              </FormField>
              <FormField label="Mode">
                <select className={inputClass} value={draft.progress.paymentMode} onChange={(event) => updateDraft("progress", { paymentMode: event.target.value })}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="cheque">Cheque</option>
                  <option value="bank_transfer">Bank</option>
                  <option value="other">Other</option>
                </select>
              </FormField>
            </div>
            <FormField label="Payment reference">
              <input className={inputClass} value={draft.progress.paymentReference} onChange={(event) => updateDraft("progress", { paymentReference: event.target.value })} />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <FileCaptureField
                label="Order proof"
                file={files.orderProof}
                accept="image/*,application/pdf"
                captureLoading={capturingFile === "orderProof"}
                onCapture={() => capturePhoto("orderProof", "Order proof")}
                onPick={(event) => setFile("orderProof", event.target.files[0])}
              />
              <FileCaptureField
                label="Payment proof"
                file={files.paymentProof}
                accept="image/*,application/pdf"
                captureLoading={capturingFile === "paymentProof"}
                onCapture={() => capturePhoto("paymentProof", "Payment proof")}
                onPick={(event) => setFile("paymentProof", event.target.files[0])}
              />
            </div>
            <LoadingButton loading={loading} icon={Send} className="w-full bg-brand-600 text-white">
              Save Visit Details
            </LoadingButton>
            <LoadingButton type="button" icon={ArrowRight} onClick={() => setScreen(screens.END_VISIT)} className="w-full bg-slate-100 text-slate-800">
              Next
            </LoadingButton>
          </form>
        </FieldCard>
      ) : null}

      {screen === screens.END_VISIT ? (
        <FieldCard title="End Visit" kicker={currentVisit?.vendorName}>
          <form onSubmit={submitVisitEnd} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <FormField label="End meter">
                <input className={inputClass} inputMode="decimal" type="number" value={draft.end.meterReading} onChange={(event) => updateDraft("end", { meterReading: event.target.value })} />
              </FormField>
              <FormField label="Status">
                <select className={inputClass} value={draft.end.status} onChange={(event) => updateDraft("end", { status: event.target.value })}>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </FormField>
            </div>
            <FormField label="Final notes">
              <textarea className={inputClass} rows={3} value={draft.end.finalNotes} onChange={(event) => updateDraft("end", { finalNotes: event.target.value })} />
            </FormField>
            <FileCaptureField
              label="End meter photo"
              file={files.endMeter}
              captureLoading={capturingFile === "endMeter"}
              onCapture={() => capturePhoto("endMeter", "End meter")}
              onPick={(event) => setFile("endMeter", event.target.files[0])}
            />
            <LoadingButton loading={loading} icon={CheckCircle} className="w-full bg-brand-600 text-white">
              End Visit
            </LoadingButton>
          </form>
        </FieldCard>
      ) : null}

      {screen === screens.END_TRIP ? (
        <FieldCard title="End Trip & Create TA/DA" kicker="Final step">
          <form onSubmit={endTrip} className="space-y-3">
            <FormField label="End meter reading">
              <input className={inputClass} inputMode="decimal" type="number" value={draft.tripEnd.meterReading} onChange={(event) => updateDraft("tripEnd", { meterReading: event.target.value })} required />
            </FormField>
            <FileCaptureField
              label="End meter photo"
              file={files.tripEndMeter}
              captureLoading={capturingFile === "tripEndMeter"}
              onCapture={() => capturePhoto("tripEndMeter", "Trip end meter")}
              onPick={(event) => setFile("tripEndMeter", event.target.files[0])}
            />
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
              <div className="mb-2 flex items-center gap-2">
                <Wallet className="h-4 w-4 text-amber-700" />
                <p className="text-sm font-bold text-amber-800">Extra allowances</p>
              </div>
              <div className="space-y-2">
                {draft.tripEnd.expenses.map((expense, index) => (
                  <div key={index} className="rounded-md bg-white p-2">
                    <div className="flex items-center justify-between gap-2">
                      <select className={inputClass} value={expense.category} onChange={(event) => updateExpense(index, "category", event.target.value)}>
                        <option value="food">Food</option>
                        <option value="travel">Travel</option>
                        <option value="other">Other</option>
                        <option value="fuel">Fuel</option>
                        <option value="parking">Parking</option>
                        <option value="toll">Toll</option>
                      </select>
                      <button type="button" className="rounded-md p-2 text-slate-500" onClick={() => removeExpense(index)} aria-label="Remove expense">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-[.7fr_1fr] gap-2">
                      <input className={inputClass} inputMode="decimal" type="number" placeholder="Amount" value={expense.amount} onChange={(event) => updateExpense(index, "amount", event.target.value)} />
                      <input className={inputClass} placeholder="Notes" value={expense.note} onChange={(event) => updateExpense(index, "note", event.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
              <LoadingButton type="button" icon={Plus} onClick={addExpense} className="mt-2 w-full bg-white text-slate-800">
                Add Expense
              </LoadingButton>
            </div>
            <FormField label="Trip notes">
              <textarea className={inputClass} rows={3} value={draft.tripEnd.notes} onChange={(event) => updateDraft("tripEnd", { notes: event.target.value })} />
            </FormField>
            <LoadingButton loading={loading} icon={CheckCircle} className="w-full bg-slate-950 text-white" disabled={Boolean(currentVisit)}>
              End Trip
            </LoadingButton>
            <LoadingButton type="button" icon={Plus} onClick={() => setScreen(screens.START_VISIT)} className="w-full bg-slate-100 text-slate-800">
              Add Another Visit
            </LoadingButton>
          </form>
        </FieldCard>
      ) : null}
    </div>
  );
};
