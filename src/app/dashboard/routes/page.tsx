import RoutePageContent from "@/components/dashboard/routes/RoutePageContent";
import {
  getBarangayOptions,
  getRoutes,
} from "@/lib/routes/data";
import {
  getVehicleDisplayOptions,
} from "@/lib/vehicles/data";

export default async function RoutesPage() {
  const [
    routes,
    barangayOptions,
    vehicleDisplayOptions,
  ] = await Promise.all([
    getRoutes(true),
    getBarangayOptions(),
    getVehicleDisplayOptions(),
  ]);

  return (
    <RoutePageContent
      initialRoutes={routes}
      barangayOptions={barangayOptions}
      vehicleDisplayOptions={vehicleDisplayOptions}
    />
  );
}
