import {
  getVehicleMaintenanceRequests,
  getVehicleMaintenanceRecords,
  getVehicles,
} from "@/lib/vehicles/data";
import VehicleManagementContent from "@/components/dashboard/vehicles/VehicleManagementContent";

export default async function VehiclesPage() {
  const [vehicles, maintenanceRequests, maintenanceRecords] = await Promise.all([
    getVehicles(),
    getVehicleMaintenanceRequests(),
    getVehicleMaintenanceRecords(),
  ]);

  return (
    <VehicleManagementContent
      key={[
        ...maintenanceRequests.map(
          (request) => `${request.id}:${request.status}:${request.updatedAt}`
        ),
        ...maintenanceRecords.map(
          (record) => `${record.id}:${record.status}:${record.updatedAt}`
        ),
      ].join("|")}
      initialVehicles={vehicles}
      initialMaintenanceRequests={maintenanceRequests}
      initialMaintenanceRecords={maintenanceRecords}
    />
  );
}
