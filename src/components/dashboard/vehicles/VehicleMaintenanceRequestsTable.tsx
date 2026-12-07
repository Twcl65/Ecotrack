"use client";

import { Search } from "lucide-react";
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

function formatMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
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
                  <button
                    type="button"
                    onClick={() => openRequest(request)}
                    className="rounded-md border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    View / Edit
                  </button>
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

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-request-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
          >
            <header className="border-b border-gray-100 px-5 py-4">
              <h4 id="maintenance-request-title" className="text-lg font-bold text-gray-900">
                Maintenance Request Details
              </h4>
              <p className="mt-1 text-xs text-gray-500">
                {selected.id.slice(0, 8).toUpperCase()} · Submitted {formatDate(selected.requestedAt)}
              </p>
            </header>
            <form onSubmit={saveRequest} className="space-y-4 p-5">
              <dl className="grid gap-3 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-gray-500">Vehicle</dt>
                  <dd className="font-semibold text-gray-900">
                    {selected.vehicleCode} · {selected.plateNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Driver</dt>
                  <dd className="font-semibold text-gray-900">{selected.driverName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Request type</dt>
                  <dd className="font-semibold text-gray-900">{selected.requestType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Preferred month</dt>
                  <dd className="font-semibold text-gray-900">
                    {selected.preferredMaintenanceMonth
                      ? formatMonth(selected.preferredMaintenanceMonth)
                      : "Not specified"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-gray-500">Description</dt>
                  <dd className="whitespace-pre-wrap text-gray-800">{selected.description}</dd>
                </div>
              </dl>
              <div className="grid gap-3 sm:grid-cols-2">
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
                  Next service maintenance date
                  <input
                    required={status === "approved"}
                    disabled={status === "completed" || status === "rejected"}
                    type="date"
                    value={scheduledDate}
                    onChange={(event) => setScheduledDate(event.target.value)}
                    aria-describedby="scheduled-maintenance-help"
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm disabled:bg-gray-50"
                  />
                  <span id="scheduled-maintenance-help" className="mt-1 block font-normal text-gray-500">
                    Choose the planned service date. A date is required to approve this request.
                  </span>
                </label>
              </div>
              <label className="block text-xs font-medium text-gray-700">
                Admin response / notes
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
                  Close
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
