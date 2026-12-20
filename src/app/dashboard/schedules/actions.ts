"use server";

import { revalidatePath } from "next/cache";
import { getDriverOptions, getRoutes } from "@/lib/routes/data";
import { getScheduleBarangayOptions, getScheduleRouteOptions } from "@/lib/schedules/data";
import { getActiveVehicleOptions } from "@/lib/vehicles/data";
import { createClient } from "@/lib/supabase/server";
import { mapScheduleRow, toDbTime } from "@/lib/schedules/format";
import type { Schedule, ScheduleFormValues, ScheduleRouteOption, ScheduleStatus } from "@/types/schedules";
import type { VehicleOption } from "@/types/vehicles";

type ActionResult =
  | { success: true; schedule?: Schedule }
  | { success: false; error: string };

function validateForm(values: ScheduleFormValues): string | null {
  if (values.barangay.length === 0) return "Select at least one barangay.";
  if (values.barangay.includes("Maintenance") && values.barangay.length > 1) {
    return "Maintenance cannot be combined with other barangays.";
  }
  if (!values.collectionDate) return "Collection date is required.";
  if (!values.status) return "Status is required.";
  const isMaintenance = values.barangay.includes("Maintenance");
  if (!isMaintenance && !values.driver) {
    return "Driver is required.";
  }
  if (!isMaintenance && (!values.timeStart || !values.timeEnd)) {
    return "Collection time is required.";
  }
  if (
    !isMaintenance &&
    values.status !== "no_collection" &&
    !values.routeId
  ) {
    return "Route is required.";
  }
  return null;
}

function normalizeDriverName(value: string | null | undefined): string {
  return value?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";
}

async function validateVehicleSelection(
  values: ScheduleFormValues,
  scheduleId?: string
): Promise<string | null> {
  if (
    !values.vehicleId ||
    values.barangay.includes("Maintenance") ||
    values.status === "no_collection"
  ) {
    return null;
  }
  if (!values.driver) return "Select a driver for the selected vehicle.";

  const supabase = await createClient();
  const { data: vehicle, error } = await supabase
    .from("vehicles")
    .select("status")
    .eq("id", values.vehicleId)
    .maybeSingle();

  if (error) return `Could not verify the selected vehicle: ${error.message}`;
  if (vehicle?.status === "active") return null;

  if (scheduleId) {
    const { data: existingSchedule, error: scheduleError } = await supabase
      .from("collection_schedules")
      .select("vehicle_id, driver")
      .eq("id", scheduleId)
      .maybeSingle();

    if (scheduleError) {
      return `Could not verify the current schedule vehicle: ${scheduleError.message}`;
    }
    if (
      existingSchedule?.vehicle_id === values.vehicleId &&
      normalizeDriverName(existingSchedule.driver) === normalizeDriverName(values.driver)
    ) {
      return null;
    }
  }

  return "Select an active vehicle for this schedule.";
}

function toInsertRow(values: ScheduleFormValues) {
  const isMaintenance =
    values.barangay.includes("Maintenance") || values.status === "no_collection";

  return {
    barangay: values.barangay.join(", "),
    collection_date: values.collectionDate,
    route_id: isMaintenance || !values.routeId ? null : values.routeId,
    vehicle_id: isMaintenance ? null : values.vehicleId || null,
    time_start: isMaintenance ? null : toDbTime(values.timeStart),
    time_end: isMaintenance ? null : toDbTime(values.timeEnd),
    driver: isMaintenance ? null : values.driver || null,
    status: values.status as ScheduleStatus,
  };
}

async function mapSavedSchedule(row: {
  id: string;
  barangay: string;
  collection_date: string;
  route_id?: string | null;
  vehicle_id?: string | null;
  actual_distance_km?: number | null;
  time_start: string | null;
  time_end: string | null;
  driver: string | null;
  status: string;
}): Promise<Schedule> {
  if (!row.route_id) return mapScheduleRow(row);
  const routes = await getRoutes();
  const route = routes.find((r) => r.id === row.route_id);
  return mapScheduleRow(row, route);
}

export async function createSchedule(
  values: ScheduleFormValues
): Promise<ActionResult> {
  const validationError = validateForm(values);
  if (validationError) return { success: false, error: validationError };

  const vehicleError = await validateVehicleSelection(values);
  if (vehicleError) return { success: false, error: vehicleError };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_schedules")
    .insert(toInsertRow(values))
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/schedules");
  revalidatePath("/dashboard/routes");
  revalidatePath("/dashboard");
  return { success: true, schedule: await mapSavedSchedule(data) };
}

export async function updateSchedule(
  id: string,
  values: ScheduleFormValues
): Promise<ActionResult> {
  const validationError = validateForm(values);
  if (validationError) return { success: false, error: validationError };

  const vehicleError = await validateVehicleSelection(values, id);
  if (vehicleError) return { success: false, error: vehicleError };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_schedules")
    .update({ ...toInsertRow(values), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/schedules");
  revalidatePath("/dashboard/routes");
  revalidatePath("/dashboard");
  return { success: true, schedule: await mapSavedSchedule(data) };
}

export async function archiveSchedule(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("collection_schedules")
    .update({
      archived_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .is("archived_at", null);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/schedules");
  revalidatePath("/dashboard/routes");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function fetchDriverOptions(): Promise<string[]> {
  return getDriverOptions();
}

export async function fetchScheduleFormOptions(): Promise<{
  driverOptions: string[];
  barangayOptions: string[];
  routeOptions: ScheduleRouteOption[];
  vehicleOptions: VehicleOption[];
}> {
  const [driverOptions, barangayOptions, routeOptions, vehicleOptions] = await Promise.all([
    getDriverOptions(),
    getScheduleBarangayOptions(),
    getScheduleRouteOptions(),
    getActiveVehicleOptions(),
  ]);
  return { driverOptions, barangayOptions, routeOptions, vehicleOptions };
}
