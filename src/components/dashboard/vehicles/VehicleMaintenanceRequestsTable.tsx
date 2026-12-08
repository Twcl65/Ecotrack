"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { updateVehicleMaintenanceRequest } from "@/app/dashboard/vehicles/actions";
import type {
  Vehicle,
  VehicleMaintenanceRequest,
  VehicleMaintenanceRequestStatus,
} from "@/types/vehicles";

type Props = {
  initialRequests: VehicleMaintenanceRequest[];
  onVehicleUpdated: (vehicle: Vehicle) => void;
};

const STATUSES: VehicleMaintenanceRequestStatus[] = [
  "pending",
  "approved",
  "in_progress",
  "completed",
  "rejected",
];

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatPreferredDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day ?? 1).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: day ? "numeric" : undefined,
  });
}

export default function VehicleMaintenanceRequestsTable({
  initialRequests,
  onVehicleUpdated,
}: Props) {
  const [requests, setRequests] = useState(initialRequests);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<VehicleMaintenanceRequest | null>(null);
  const [viewing, setViewing] = useState<VehicleMaintenanceRequest | null>(null);
  const [status, setStatus] = useState<VehicleMaintenanceRequestStatus>("pending");
  const [scheduledDate, setScheduledDate] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const visibleRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests
      .filter((request) => statusFilter === "all" || request.status === statusFilter)
      .filter((request) =>
        !query ||
        [
          request.vehicleCode,
          request.plateNumber,
          request.driverName,
          request.requestType,
          request.description,
        ].some((value) => value.toLowerCase().includes(query))
      );
  }, [requests, search, statusFilter]);

  function openRequest(request: VehicleMaintenanceRequest) {
    setSelected(request);
    setStatus(request.status);
    setScheduledDate(request.scheduledMaintenanceDate ?? "");
    setAdminNote(request.adminNote ?? "");
    setError("");
  }

  async function saveRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      const result = await updateVehicleMaintenanceRequest(
        selected.id,
        status,
        adminNote,
        status === "completed" || status === "rejected"
          ? undefined
          : scheduledDate || undefined
      );
      if (!result.success) {
        setError(result.error);
        return;
      }
      if (result.vehicle) onVehicleUpdated(result.vehicle);
      setRequests((current) =>
        current.map((request) =>
          request.id === selected.id
            ? {
                ...request,
                status,
                adminNote: adminNote.trim() || null,
                scheduledMaintenanceDate:
                  scheduledDate || request.scheduledMaintenanceDate,
                updatedAt: new Date().toISOString(),
              }
            : request
        )
      );
      setSelected(null);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not update maintenance request."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="dashboard-card min-h-[360px] overflow-hidden">
      <header className="border-b border-gray-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-gray-900">
          Driver Maintenance Requests
        </h3>
        <p className="text-xs text-gray-500">
          Review driver-submitted service requests and update their status.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-gray-100 p-3">
        <label className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search vehicle, driver, or request"
            className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-eco-primary"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter requests by status"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
            <tr>
              {["Request", "Vehicle", "Driver", "Type", "Requested", "Status", "Action"].map(
                (heading) => (
                  <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {visibleRequests.map((request) => (
              <tr key={request.id} className="border-b border-gray-100 last:border-0">
                <td className="px-4 py-3 font-mono text-gray-500">
                  {request.id.slice(0, 8).toUpperCase()}
                </td>
                <td className="px-4 py-3">
                  <span className="block font-semibold text-gray-900">{request.vehicleCode}</span>
                  <span className="text-gray-500">{request.plateNumber || "—"}</span>
                </td>
                <td className="px-4 py-3 text-gray-700">{request.driverName}</td>
                <td className="px-4 py-3 text-gray-700">{request.requestType}</td>
                <td className="px-4 py-3 text-gray-600">{formatDate(request.requestedAt)}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold capitalize text-amber-800">
                    {request.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewing(request)}
                      className="rounded-md border border-eco-primary px-2.5 py-1.5 font-semibold text-eco-primary hover:bg-eco-light"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => openRequest(request)}
                      className="rounded-md bg-eco-primary px-2.5 py-1.5 font-semibold text-white hover:bg-eco-dark"
                    >
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visibleRequests.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                  No maintenance requests match this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-request-view-title"
            className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-xl"
          >
            <header className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h4 id="maintenance-request-view-title" className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <span className="rounded-md bg-emerald-100 p-1 text-eco-primary">
                  <Search className="h-4 w-4" />
                </span>
                View Request Details
              </h4>
              <button
                type="button"
                onClick={() => setViewing(null)}
                aria-label="Close"
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="p-4">
              <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
                <div className="h-16 w-20 rounded-md bg-[linear-gradient(135deg,#dce8dc,#1d4d35)]" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-gray-900">REQ-{viewing.id.replace(/-/g,"").slice(0,3).toUpperCase()}</span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold capitalize text-amber-700">
                      {viewing.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 max-w-[220px] text-[11px] text-gray-600">
                    Maintenance request submitted by <strong>{viewing.driverName}</strong>.
                  </p>
                </div>
              </div>

              <h5 className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-800">
                <span className="rounded bg-gray-100 px-1.5 py-1">▣</span>
                Request Information
              </h5>
              <dl className="mt-2 grid grid-cols-[125px_1fr] gap-x-3 gap-y-1.5 text-xs">
                <dt className="font-semibold text-gray-700">Request ID</dt>
                <dd className="text-gray-700">REQ-{viewing.id.replace(/-/g,"").slice(0,3).toUpperCase()}</dd>
                <dt className="font-semibold text-gray-700">Driver Name</dt>
                <dd className="text-gray-700">{viewing.driverName}</dd>
                <dt className="font-semibold text-gray-700">Contact Number</dt>
                <dd className="text-gray-700">Not available</dd>
                <dt className="font-semibold text-gray-700">Vehicle (Plate No.)</dt>
                <dd className="text-gray-700">{viewing.vehicleCode} · {viewing.plateNumber}</dd>
                <dt className="font-semibold text-gray-700">Maintenance Type</dt>
                <dd className="text-gray-700">{viewing.requestType}</dd>
                <dt className="font-semibold text-gray-700">Preferred Date</dt>
                <dd className="text-gray-700">{viewing.preferredMaintenanceDate ? formatPreferredDate(viewing.preferredMaintenanceDate) : "Not specified"}</dd>
                <dt className="font-semibold text-gray-700">Date Submitted</dt>
                <dd className="text-gray-700">{formatDate(viewing.requestedAt)}</dd>
                <dt className="font-semibold text-gray-700">Status</dt>
                <dd className="text-gray-700 capitalize">{viewing.status.replace("_", " ")}</dd>
              </dl>

              <h5 className="mt-4 flex items-center gap-2 text-xs font-bold text-gray-800">
                <span className="rounded bg-gray-100 px-1.5 py-1">◎</span>
                Request Details / Remarks
              </h5>
              <p className="mt-2 text-xs text-gray-700">{viewing.description}</p>
              <div className="mt-4 flex justify-end">
                <button type="button" onClick={() => setViewing(null)} className="rounded-md border border-gray-200 px-5 py-2 text-xs font-semibold text-gray-700">
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-request-title"
            className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-lg bg-white shadow-xl"
          >
            <header className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h4 id="maintenance-request-title" className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <span className="rounded-md bg-emerald-100 p-1 text-eco-primary">▣</span>
                Edit Maintenance Request
              </h4>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded p-1 text-gray-500 hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </header>
            <form onSubmit={saveRequest} className="space-y-4 p-4">
              <div>
                <p className="text-[11px] font-medium text-gray-500">Request ID</p>
                <p className="mt-1 text-sm font-bold text-gray-900">REQ-{selected.id.replace(/-/g,"").slice(0,3).toUpperCase()}</p>
              </div>
              <div className="grid gap-3">
                <label className="block text-xs font-medium text-gray-700">
                  Status
                  <select
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as VehicleMaintenanceRequestStatus)
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm capitalize"
                  >
                    {STATUSES.map((value) => (
                      <option key={value} value={value}>{value.replace("_", " ")}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Next Maintenance Date
                  <input
                    required={status === "approved"}
                    disabled={status === "completed" || status === "rejected"}
                    type="date"
                    value={scheduledDate}
                    onChange={(event) => setScheduledDate(event.target.value)}
                    aria-describedby="scheduled-maintenance-help"
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm disabled:bg-gray-50"
                  />
                  <span id="scheduled-maintenance-help" className="sr-only">
                    Choose the planned service date. A date is required to approve this request.
                  </span>
                </label>
              </div>
              <label className="block text-xs font-medium text-gray-700">
                Remarks (Optional)
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"
                />
              </label>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  disabled={saving}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-eco-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
