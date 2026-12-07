"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  History,
  Plus,
  Search,
  Truck,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  saveVehicle,
  updateVehiclePhoto,
} from "@/app/dashboard/vehicles/actions";
import { createClient } from "@/lib/supabase/client";
import type {
  Vehicle,
  VehicleFormValues,
  VehicleMaintenanceRecord,
  VehicleMaintenanceRequest,
} from "@/types/vehicles";
import VehicleFormModal from "./VehicleFormModal";
import VehicleMaintenanceRecordsPanel from "./VehicleMaintenanceRecordsPanel";
import VehicleMaintenanceRequestsTable from "./VehicleMaintenanceRequestsTable";

type Props = {
  initialVehicles: Vehicle[];
  initialMaintenanceRequests: VehicleMaintenanceRequest[];
  initialMaintenanceRecords: VehicleMaintenanceRecord[];
};

type MaintenanceStatus = "up-to-date" | "due-soon" | "overdue" | "not-scheduled";
type ActiveTab = "inventory" | "schedule" | "requests" | "history";

function maintenanceStatus(vehicle: Vehicle, today: string): MaintenanceStatus {
  const dateIsDue = Boolean(
    vehicle.nextMaintenanceDate && vehicle.nextMaintenanceDate < today
  );
  const kilometersRemaining =
    vehicle.nextMaintenanceOdometerKm === null
      ? null
      : vehicle.nextMaintenanceOdometerKm - vehicle.currentOdometerKm;
  if (dateIsDue || (kilometersRemaining !== null && kilometersRemaining <= 0)) {
    return "overdue";
  }
  const dateIsSoon = vehicle.nextMaintenanceDate
    ? Math.ceil(
        (new Date(`${vehicle.nextMaintenanceDate}T00:00:00Z`).getTime() -
          new Date(`${today}T00:00:00Z`).getTime()) /
          86_400_000
      ) <= 30
    : false;
  if (dateIsSoon || (kilometersRemaining !== null && kilometersRemaining <= 500)) {
    return "due-soon";
  }
  return vehicle.nextMaintenanceDate || kilometersRemaining !== null
    ? "up-to-date"
    : "not-scheduled";
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function statusLabel(status: MaintenanceStatus) {
  switch (status) {
    case "up-to-date":
      return "Up to Date";
    case "due-soon":
      return "Due Soon";
    case "overdue":
      return "Overdue";
    case "not-scheduled":
      return "Not Scheduled";
  }
}

function upsertVehicle(current: Vehicle[], vehicle: Vehicle) {
  return current.some((item) => item.id === vehicle.id)
    ? current.map((item) => (item.id === vehicle.id ? vehicle : item))
    : [vehicle, ...current];
}

export default function VehicleManagementContent({
  initialVehicles,
  initialMaintenanceRequests,
  initialMaintenanceRecords,
}: Props) {
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("inventory");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pageError, setPageError] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const supabase = useMemo(() => createClient(), []);

  const counts = useMemo(
    () =>
      vehicles.reduce(
        (result, vehicle) => {
          result.total += 1;
          if (vehicle.status === "active") result.operational += 1;
          const status = maintenanceStatus(vehicle, today);
          if (status === "due-soon") result.dueSoon += 1;
          if (status === "overdue") result.overdue += 1;
          return result;
        },
        { total: 0, operational: 0, dueSoon: 0, overdue: 0 }
      ),
    [today, vehicles]
  );

  const visibleVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      const matchesStatus = statusFilter === "all" || vehicle.status === statusFilter;
      const matchesSearch =
        !query ||
        [
          vehicle.vehicleCode,
          vehicle.plateNumber,
          vehicle.model,
          vehicle.vehicleType,
        ].some((value) => value.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [search, statusFilter, vehicles]);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
    setPageError("");
  }

  async function handleSave(values: VehicleFormValues, photo?: File) {
    const result = await saveVehicle(editing?.id ?? null, values);
    if (!result.success) {
      setPageError(result.error);
      return result;
    }

    let savedVehicle = result.vehicle;
    if (photo) {
      const photoPath = `${savedVehicle.id}/vehicle-photo`;
      const { error: uploadError } = await supabase.storage
        .from("vehicle-photos")
        .upload(photoPath, photo, {
          contentType: photo.type,
          upsert: true,
        });

      if (uploadError) {
        setVehicles((current) => upsertVehicle(current, savedVehicle));
        setEditing(savedVehicle);
        const message = `Vehicle details were saved, but the photo could not be uploaded: ${uploadError.message}`;
        setPageError(message);
        return { success: false, error: message };
      }

      const photoResult = await updateVehiclePhoto(savedVehicle.id, photoPath);
      if (!photoResult.success) {
        setVehicles((current) => upsertVehicle(current, savedVehicle));
        setEditing(savedVehicle);
        const message = `Vehicle details were saved, but the photo could not be linked: ${photoResult.error}`;
        setPageError(message);
        return { success: false, error: message };
      }
      savedVehicle = photoResult.vehicle;
    }

    setVehicles((current) => upsertVehicle(current, savedVehicle));
    setFormOpen(false);
    setEditing(null);
    setPageError("");
    return { success: true };
  }

  function openEdit(vehicle: Vehicle) {
    setEditing(vehicle);
    setFormOpen(true);
    setPageError("");
  }

  const tabs: { id: ActiveTab; label: string; icon: typeof Truck }[] = [
    { id: "inventory", label: "Vehicle Inventory", icon: Truck },
    { id: "schedule", label: "Maintenance Schedule", icon: Wrench },
    { id: "requests", label: "Driver Requests", icon: ClipboardList },
    { id: "history", label: "Maintenance History", icon: History },
  ];

  return (
    <div className="vehicles-page flex h-full flex-col gap-3 overflow-y-auto">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 sm:text-base">Manage Vehicles</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage fleet details, driver assignments, servicing, and maintenance history.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-eco-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-eco-dark"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </button>
      </div>

      <div className="vehicles-kpi-row shrink-0">
        <KpiCard label="Total Vehicles" value={counts.total} icon={Truck} color="green" />
        <KpiCard label="Operational" value={counts.operational} icon={CheckCircle2} color="blue" />
        <KpiCard label="Due for Maintenance" value={counts.dueSoon} icon={Wrench} color="amber" />
        <KpiCard label="Overdue" value={counts.overdue} icon={AlertTriangle} color="red" />
      </div>

      <nav
        aria-label="Vehicle management sections"
        className="flex shrink-0 gap-1 overflow-x-auto rounded-lg border border-gray-200 bg-white p-1"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === id
                ? "bg-eco-primary text-white"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>

      {pageError && (
        <p role="alert" className="shrink-0 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {pageError}
        </p>
      )}

      {activeTab === "inventory" && (
        <section className="dashboard-card min-h-[360px] flex-1 overflow-hidden">
          <header className="border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">Vehicle Inventory</h3>
            <p className="text-xs text-gray-500">
              Showing {visibleVehicles.length} of {vehicles.length} vehicles.
            </p>
          </header>
          <div className="flex flex-wrap gap-2 border-b border-gray-100 p-3">
            <label className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search ID, plate, model, or driver"
                className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-eco-primary"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter vehicles by status"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
            >
              <option value="all">All vehicle statuses</option>
              <option value="active">Operational</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
                <tr>
                  {["Vehicle", "Type / model", "Odometer", "Service", "Status", "Action"].map(
                    (heading) => (
                      <th key={heading} className="px-3 py-3 font-semibold">{heading}</th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleVehicles.map((vehicle) => {
                  const status = maintenanceStatus(vehicle, today);
                  const photoUrl = vehicle.photoPath
                    ? supabase.storage.from("vehicle-photos").getPublicUrl(vehicle.photoPath).data.publicUrl
                    : null;
                  return (
                    <tr key={vehicle.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/60">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            role={photoUrl ? "img" : undefined}
                            aria-label={photoUrl ? `${vehicle.model} vehicle photo` : undefined}
                            className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-gray-50 bg-cover bg-center text-[10px] text-gray-400"
                            style={{ backgroundImage: photoUrl ? `url("${photoUrl}")` : undefined }}
                          >
                            {!photoUrl && "No photo"}
                          </div>
                          <div>
                            <span className="block font-bold text-gray-900">{vehicle.vehicleCode}</span>
                            <span className="text-gray-500">{vehicle.plateNumber}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        <span className="block">{vehicle.vehicleType}</span>
                        <span className="text-gray-500">{vehicle.model}</span>
                      </td>
                      <td className="px-3 py-3 tabular-nums text-gray-700">
                        <span className="block">{vehicle.currentOdometerKm.toLocaleString()} km current</span>
                        <span className="text-gray-500">
                          {(vehicle.currentOdometerKm - vehicle.startingOdometerKm).toLocaleString()} km traveled
                        </span>
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        <span className="block">{vehicle.maintenanceType || "Not scheduled"}</span>
                        <span className="text-gray-500">
                          Next: {formatDate(vehicle.nextMaintenanceDate)}
                          {vehicle.nextMaintenanceOdometerKm !== null
                            ? ` · ${vehicle.nextMaintenanceOdometerKm.toLocaleString()} km`
                            : ""}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          label={vehicle.status === "inactive" ? "Inactive" : statusLabel(status)}
                          variant={vehicle.status === "inactive" ? "gray" : status}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => openEdit(vehicle)}
                          className="rounded-md border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          View / Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {visibleVehicles.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                      {vehicles.length ? "No vehicles match this search." : "No vehicles have been added yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "schedule" && (
        <VehicleMaintenanceRecordsPanel
          mode="schedule"
          initialRecords={initialMaintenanceRecords}
          vehicles={vehicles}
          onVehicleUpdated={(vehicle) =>
            setVehicles((current) => upsertVehicle(current, vehicle))
          }
        />
      )}
      {activeTab === "history" && (
        <VehicleMaintenanceRecordsPanel
          mode="history"
          initialRecords={initialMaintenanceRecords}
          vehicles={vehicles}
          onVehicleUpdated={(vehicle) =>
            setVehicles((current) => upsertVehicle(current, vehicle))
          }
        />
      )}
      {activeTab === "requests" && (
        <VehicleMaintenanceRequestsTable
          initialRequests={initialMaintenanceRequests}
          onVehicleUpdated={(vehicle) =>
            setVehicles((current) => upsertVehicle(current, vehicle))
          }
        />
      )}

      {formOpen && (
        <VehicleFormModal
          vehicle={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: typeof Truck;
  color: "green" | "blue" | "amber" | "red";
}) {
  const colorClass = {
    green: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
  }[color];

  return (
    <div className="dashboard-card flex items-center gap-3 px-3 py-2.5">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${colorClass}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs font-medium text-gray-600">{label}</p>
        <p className="text-xl font-bold leading-tight text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function StatusBadge({
  label,
  variant,
}: {
  label: string;
  variant: MaintenanceStatus | "gray";
}) {
  const styles = {
    "up-to-date": "bg-emerald-100 text-emerald-800",
    "due-soon": "bg-amber-100 text-amber-800",
    overdue: "bg-red-100 text-red-800",
    "not-scheduled": "bg-gray-100 text-gray-700",
    gray: "bg-gray-100 text-gray-700",
  }[variant];

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${styles}`}>
      {label}
    </span>
  );
}
