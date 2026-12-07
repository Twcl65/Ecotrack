"use client";

import { Plus, Search, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { saveVehicleMaintenanceRecord } from "@/app/dashboard/vehicles/actions";
import type {
  Vehicle,
  VehicleMaintenanceRecord,
  VehicleMaintenanceRecordStatus,
  VehicleMaintenanceRecordValues,
} from "@/types/vehicles";

type Props = {
  mode: "schedule" | "history";
  initialRecords: VehicleMaintenanceRecord[];
  vehicles: Vehicle[];
  onVehicleUpdated: (vehicle: Vehicle) => void;
};

const EMPTY_VALUES: VehicleMaintenanceRecordValues = {
  vehicleId: "",
  serviceType: "",
  scheduledDate: "",
  targetOdometerKm: "",
  status: "scheduled",
  notes: "",
};

const STATUS_LABELS: Record<VehicleMaintenanceRecordStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function VehicleMaintenanceRecordsPanel({
  mode,
  initialRecords,
  vehicles,
  onVehicleUpdated,
}: Props) {
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleMaintenanceRecord | null>(null);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records
      .filter((record) =>
        mode === "history"
          ? record.status === "completed"
          : record.status !== "completed"
      )
      .filter((record) => statusFilter === "all" || record.status === statusFilter)
      .filter((record) =>
        !query ||
        [
          record.vehicleCode,
          record.plateNumber,
          record.serviceType,
          record.notes ?? "",
        ].some((value) => value.toLowerCase().includes(query))
      )
      .sort((a, b) =>
        mode === "history"
          ? (b.completedAt ?? b.scheduledDate).localeCompare(
              a.completedAt ?? a.scheduledDate
            )
          : a.scheduledDate.localeCompare(b.scheduledDate)
      );
  }, [mode, records, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setValues({
      ...EMPTY_VALUES,
      vehicleId: vehicles[0]?.id ?? "",
      scheduledDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setDialogOpen(true);
  }

  function openEdit(record: VehicleMaintenanceRecord) {
    setEditing(record);
    setValues({
      vehicleId: record.vehicleId,
      serviceType: record.serviceType,
      scheduledDate: record.scheduledDate,
      targetOdometerKm:
        record.targetOdometerKm === null ? "" : String(record.targetOdometerKm),
      status: record.status,
      notes: record.notes ?? "",
    });
    setError("");
    setDialogOpen(true);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await saveVehicleMaintenanceRecord(editing?.id ?? null, values);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setRecords((current) => {
        const exists = current.some((record) => record.id === result.record.id);
        return exists
          ? current.map((record) =>
              record.id === result.record.id ? result.record : record
            )
          : [result.record, ...current];
      });
      onVehicleUpdated(result.vehicle);
      setDialogOpen(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save maintenance record."
      );
    } finally {
      setSaving(false);
    }
  }

  const title = mode === "history" ? "Maintenance History" : "Maintenance Schedule";
  const statuses =
    mode === "history"
      ? (["completed"] as VehicleMaintenanceRecordStatus[])
      : (["scheduled", "in_progress", "cancelled"] as VehicleMaintenanceRecordStatus[]);

  return (
    <section className="dashboard-card min-h-[360px] overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-500">
            {mode === "history"
              ? "Completed services recorded against each vehicle."
              : "Plan upcoming vehicle servicing and track progress."}
          </p>
        </div>
        {mode === "schedule" && (
          <button
            type="button"
            onClick={openCreate}
            disabled={vehicles.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-eco-primary px-3 py-2 text-xs font-semibold text-white hover:bg-eco-dark disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Schedule
          </button>
        )}
      </header>

      <div className="flex flex-wrap gap-2 border-b border-gray-100 p-3">
        <label className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search vehicle or service"
            className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-eco-primary"
          />
        </label>
        {mode === "schedule" && (
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter schedules by status"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
          >
            <option value="all">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
            <tr>
              {[
                "Vehicle",
                "Service",
                mode === "history" ? "Completed" : "Scheduled date",
                mode === "history" ? "Service odometer" : "Target odometer",
                "Status",
                "Action",
              ].map((heading) => (
                <th key={heading} className="px-4 py-3 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRecords.map((record) => (
              <tr key={record.id} className="border-b border-gray-100 last:border-0">
                <td className="px-4 py-3">
                  <span className="block font-semibold text-gray-900">{record.vehicleCode}</span>
                  <span className="text-gray-500">{record.plateNumber || "—"}</span>
                </td>
                <td className="px-4 py-3 text-gray-700">{record.serviceType}</td>
                <td className="px-4 py-3 text-gray-700">
                  {formatDate(mode === "history" ? record.completedAt : record.scheduledDate)}
                </td>
                <td className="px-4 py-3 tabular-nums text-gray-700">
                  {mode === "history"
                    ? record.completedOdometerKm?.toLocaleString() ?? "—"
                    : record.targetOdometerKm?.toLocaleString() ?? "—"}{" "}
                  km
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 font-semibold ${
                      record.status === "completed"
                        ? "bg-emerald-100 text-emerald-800"
                        : record.status === "in_progress"
                          ? "bg-blue-100 text-blue-800"
                          : record.status === "cancelled"
                            ? "bg-gray-100 text-gray-600"
                            : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {STATUS_LABELS[record.status]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => openEdit(record)}
                    className="rounded-md border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {mode === "history" ? "View" : "Edit"}
                  </button>
                </td>
              </tr>
            ))}
            {visibleRecords.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                  <Wrench className="mx-auto mb-2 h-5 w-5" />
                  {mode === "history"
                    ? "No completed maintenance records yet."
                    : "No maintenance schedules match this view."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-record-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl"
          >
            <div className="border-b border-gray-100 px-5 py-4">
              <h4 id="maintenance-record-title" className="text-lg font-bold text-gray-900">
                {mode === "history" ? "Maintenance Record" : editing ? "Edit Schedule" : "Add Maintenance Schedule"}
              </h4>
            </div>
            <form onSubmit={submit} className="space-y-4 p-5">
              <label className="block text-xs font-medium text-gray-700">
                Vehicle
                <select
                  required
                  disabled={Boolean(editing) || mode === "history"}
                  value={values.vehicleId}
                  onChange={(event) =>
                    setValues({ ...values, vehicleId: event.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm disabled:bg-gray-50"
                >
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.vehicleCode} · {vehicle.plateNumber} · {vehicle.model}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-gray-700">
                  Service type
                  <input
                    required
                    maxLength={100}
                    readOnly={mode === "history"}
                    value={values.serviceType}
                    onChange={(event) =>
                      setValues({ ...values, serviceType: event.target.value })
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Scheduled date
                  <input
                    required
                    type="date"
                    readOnly={mode === "history"}
                    value={values.scheduledDate}
                    onChange={(event) =>
                      setValues({ ...values, scheduledDate: event.target.value })
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Target odometer (km)
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    readOnly={mode === "history"}
                    value={values.targetOdometerKm}
                    onChange={(event) =>
                      setValues({ ...values, targetOdometerKm: event.target.value })
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Status
                  <select
                    disabled={mode === "history"}
                    value={values.status}
                    onChange={(event) =>
                      setValues({
                        ...values,
                        status: event.target.value as VehicleMaintenanceRecordStatus,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                  >
                    {Object.entries(STATUS_LABELS).map(([status, label]) => (
                      <option key={status} value={status}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-xs font-medium text-gray-700">
                Notes
                <textarea
                  rows={3}
                  maxLength={1000}
                  readOnly={mode === "history"}
                  value={values.notes}
                  onChange={(event) => setValues({ ...values, notes: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"
                />
              </label>
              {editing?.status === "completed" && (
                <p className="text-xs text-gray-500">
                  Completed {formatDate(editing.completedAt)} at{" "}
                  {editing.completedOdometerKm?.toLocaleString() ?? "—"} km.
                </p>
              )}
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  disabled={saving}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700"
                >
                  Close
                </button>
                {mode === "schedule" && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-eco-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Schedule"}
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
