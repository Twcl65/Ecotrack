import RoutePageContent from "@/components/dashboard/routes/RoutePageContent";
import {
  getBarangayOptions,
  getRoutes,
} from "@/lib/routes/data";
import {
  getVehicleDisplayOptions,
} from "@/lib/vehicles/data";
import { getSchedules } from "@/lib/schedules/data";

export default async function RoutesPage() {
  const [
    routes,
    barangayOptions,
    vehicleDisplayOptions,
    schedules,
  ] = await Promise.all([
    getRoutes(true),
    getBarangayOptions(),
    getVehicleDisplayOptions(),
    getSchedules(),
  ]);

  return (
    <RoutePageContent
      initialRoutes={routes}
      barangayOptions={barangayOptions}
      vehicleDisplayOptions={vehicleDisplayOptions}
      schedules={schedules}
    />
  );
}
