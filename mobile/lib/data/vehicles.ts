import { supabase } from "../supabase";
import { todayIso } from "../date";

export type DriverVehicle = {
  id: string;
  vehicleCode: string;
  plateNumber: string;
  vehicleType: string;
  model: string;
  currentOdometerKm: number;
  lastMaintenanceDate: string | null;
  lastMaintenanceOdometerKm: number | null;
  nextMaintenanceDate: string | null;
  nextMaintenanceOdometerKm: number | null;
  maintenanceType: string | null;
};

export type DriverVehicleMaintenanceRequest = {
  id: string;
  vehicleId: string;
  plateNumber?: string;
  vehicleType?: string;
  vehicleModel?: string;
  requestType: string;
  description: string;
  preferredMaintenanceDate: string | null;
  status: string;
  adminNote: string | null;
  scheduledMaintenanceDate: string | null;
  requestedAt: string;
  updatedAt: string;
};

export const VEHICLE_MAINTENANCE_REQUEST_TYPES = [
  "Routine maintenance",
  "Repair",
  "Oil Change",
  "Safety issue",
  "Other",
] as const;

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function fetchAssignedVehicle(
  driverName: string
): Promise<DriverVehicle | null> {
  const { data: schedules, error: scheduleError } = await supabase
    .from("collection_schedules")
    .select("vehicle_id, collection_date, status, time_start")
    .eq("driver", driverName)
    .is("archived_at", null)
    .in("status", ["ongoing", "pending", "completed"])
    .not("vehicle_id", "is", null)
    .order("collection_date", { ascending: true })
    .order("time_start", { ascending: true });

  if (scheduleError) {
    throw new Error(`Could not load your scheduled vehicle: ${scheduleError.message}`);
  }

  const today = todayIso();
  const completedToday =
    schedules?.filter(
      (schedule) =>
        schedule.status === "completed" && schedule.collection_date === today
    ) ?? [];
  const scheduledVehicle =
    schedules?.find((schedule) => schedule.status === "ongoing") ??
    schedules?.find(
      (schedule) =>
        schedule.status === "pending" && schedule.collection_date >= today
    ) ??
    completedToday[completedToday.length - 1];

  if (scheduledVehicle?.vehicle_id) {
    const { data: vehicle, error } = await supabase
      .from("vehicles")
      .select(
        "id, vehicle_code, plate_number, vehicle_type, model, current_odometer_km, last_maintenance_date, last_maintenance_odometer_km, next_maintenance_date, next_maintenance_odometer_km, maintenance_type"
      )
      .eq("id", scheduledVehicle.vehicle_id)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      throw new Error(`Could not load your scheduled vehicle: ${error.message}`);
    }

    if (vehicle) {
      return mapDriverVehicle(vehicle);
    }
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select(
      "id, vehicle_code, plate_number, vehicle_type, model, assigned_driver, current_odometer_km, last_maintenance_date, last_maintenance_odometer_km, next_maintenance_date, next_maintenance_odometer_km, maintenance_type"
    )
    .eq("status", "active")
    .limit(2);

  if (error) {
    throw new Error(`Could not load your assigned vehicle: ${error.message}`);
  }
  const normalize = (value: string | null) =>
    (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  const row = (data ?? []).find(
    (vehicle) => normalize(vehicle.assigned_driver) === normalize(driverName)
  );
  const assignedCount = (data ?? []).filter(
    (vehicle) => normalize(vehicle.assigned_driver) === normalize(driverName)
  ).length;
  if (assignedCount > 1) {
    throw new Error("More than one active vehicle is assigned to you. Contact an administrator.");
  }

  if (!row) return null;

  return mapDriverVehicle(row);
}

function mapDriverVehicle(row: {
  id: string;
  vehicle_code: string;
  plate_number: string;
  vehicle_type: string;
  model: string;
  current_odometer_km: number;
  last_maintenance_date: string | null;
  last_maintenance_odometer_km: number | null;
  next_maintenance_date: string | null;
  next_maintenance_odometer_km: number | null;
  maintenance_type: string | null;
}): DriverVehicle {
  return {
    id: row.id,
    vehicleCode: row.vehicle_code,
    plateNumber: row.plate_number,
    vehicleType: row.vehicle_type,
    model: row.model,
    currentOdometerKm: Number(row.current_odometer_km),
    lastMaintenanceDate: row.last_maintenance_date,
    lastMaintenanceOdometerKm:
      row.last_maintenance_odometer_km === null
        ? null
        : Number(row.last_maintenance_odometer_km),
    nextMaintenanceDate: row.next_maintenance_date,
    nextMaintenanceOdometerKm:
      row.next_maintenance_odometer_km === null
        ? null
        : Number(row.next_maintenance_odometer_km),
    maintenanceType: row.maintenance_type,
  };
}

export async function fetchDriverVehicleMaintenanceRequests(
  driverId: string
): Promise<DriverVehicleMaintenanceRequest[]> {
  const { data, error } = await supabase
    .from("vehicle_maintenance_requests")
    .select(
      "id, vehicle_id, request_type, description, preferred_maintenance_month, status, admin_note, scheduled_maintenance_date, requested_at, updated_at"
    )
    .eq("driver_id", driverId)
    .order("requested_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load maintenance requests: ${error.message}`);
  }

  const vehicleIds = [...new Set((data ?? []).map((row) => row.vehicle_id))];
  const { data: vehicles, error: vehicleError } = vehicleIds.length
    ? await supabase
        .from("vehicles")
        .select("id, plate_number, vehicle_type, model")
        .in("id", vehicleIds)
    : { data: [], error: null };
  if (vehicleError) {
    throw new Error(`Could not load vehicles for maintenance requests: ${vehicleError.message}`);
  }
  const vehiclesById = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));

  return (data ?? []).map((row) => ({
    id: row.id,
    vehicleId: row.vehicle_id,
    plateNumber: vehiclesById.get(row.vehicle_id)?.plate_number,
    vehicleType: vehiclesById.get(row.vehicle_id)?.vehicle_type,
    vehicleModel: vehiclesById.get(row.vehicle_id)?.model,
    requestType: row.request_type,
    description: row.description,
    preferredMaintenanceDate: row.preferred_maintenance_month,
    status: row.status,
    adminNote: row.admin_note,
    scheduledMaintenanceDate: row.scheduled_maintenance_date,
    requestedAt: row.requested_at,
    updatedAt: row.updated_at,
  }));
}

export async function fetchDriverVehicleMaintenanceNotifications(
  driverId: string
): Promise<DriverVehicleMaintenanceRequest[]> {
  const { data, error } = await supabase
    .from("vehicle_maintenance_requests")
    .select(
      "id, vehicle_id, request_type, description, preferred_maintenance_month, status, admin_note, scheduled_maintenance_date, requested_at, updated_at"
    )
    .eq("driver_id", driverId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load maintenance notifications: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    vehicleId: row.vehicle_id,
    requestType: row.request_type,
    description: row.description,
    preferredMaintenanceDate: row.preferred_maintenance_month,
    status: row.status,
    adminNote: row.admin_note,
    scheduledMaintenanceDate: row.scheduled_maintenance_date,
    requestedAt: row.requested_at,
    updatedAt: row.updated_at,
  }));
}

export async function submitVehicleMaintenanceRequest(params: {
  vehicleId: string;
  requestType: (typeof VEHICLE_MAINTENANCE_REQUEST_TYPES)[number];
  description: string;
  preferredMaintenanceDate: string;
}): Promise<
  | { success: true; request: DriverVehicleMaintenanceRequest }
  | { success: false; error: string }
> {
  const description = params.description.trim();
  if (!description) return { success: false, error: "Describe the maintenance issue." };
  if (description.length > 2000) {
    return { success: false, error: "Description must be 2,000 characters or fewer." };
  }
  if (!VEHICLE_MAINTENANCE_REQUEST_TYPES.includes(params.requestType)) {
    return { success: false, error: "Select a valid request type." };
  }
  if (!isValidDate(params.preferredMaintenanceDate)) {
    return { success: false, error: "Select a valid preferred maintenance date." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) return { success: false, error: authError.message };
  if (!user) {
    return {
      success: false,
      error: "Sign in again before sending a maintenance request.",
    };
  }

  const { data, error } = await supabase
    .from("vehicle_maintenance_requests")
    .insert({
      vehicle_id: params.vehicleId,
      driver_id: user.id,
      driver_name: "",
      request_type: params.requestType,
      description,
      preferred_maintenance_month: params.preferredMaintenanceDate,
    })
    .select(
      "id, vehicle_id, request_type, description, preferred_maintenance_month, status, admin_note, scheduled_maintenance_date, requested_at, updated_at"
    )
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    request: {
      id: data.id,
      vehicleId: data.vehicle_id,
      requestType: data.request_type,
      description: data.description,
      preferredMaintenanceDate: data.preferred_maintenance_month,
      status: data.status,
      adminNote: data.admin_note,
      scheduledMaintenanceDate: data.scheduled_maintenance_date,
      requestedAt: data.requested_at,
      updatedAt: data.updated_at,
    },
  };
}
