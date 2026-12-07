export type VehicleType = "Small Truck" | "Large Truck" | "Other";
export type VehicleStatus = "active" | "inactive";

export type Vehicle = {
  id: string;
  vehicleCode: string;
  plateNumber: string;
  vehicleType: VehicleType;
  model: string;
  photoPath: string | null;
  assignedDriver: string | null;
  startingOdometerKm: number;
  currentOdometerKm: number;
  lastMaintenanceDate: string | null;
  lastMaintenanceOdometerKm: number | null;
  nextMaintenanceDate: string | null;
  nextMaintenanceOdometerKm: number | null;
  maintenanceType: string | null;
  status: VehicleStatus;
  createdAt: string;
  updatedAt: string;
};

export type VehicleOption = {
  id: string;
  vehicleCode: string;
  model: string;
  assignedDriver: string | null;
};

export type VehicleDisplayOption = {
  vehicleCode: string;
  model: string;
  plateNumber: string;
  currentOdometerKm: number;
};

export type VehicleMaintenanceRequestStatus =
  | "pending"
  | "approved"
  | "in_progress"
  | "completed"
  | "rejected";

export type VehicleMaintenanceRequest = {
  id: string;
  vehicleId: string;
  vehicleCode: string;
  plateNumber: string;
  driverName: string;
  requestType: string;
  description: string;
  preferredMaintenanceMonth: string | null;
  status: VehicleMaintenanceRequestStatus;
  adminNote: string | null;
  scheduledMaintenanceDate: string | null;
  requestedAt: string;
  updatedAt: string;
};

export type VehicleMaintenanceRecordStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

export type VehicleMaintenanceRecord = {
  id: string;
  vehicleId: string;
  vehicleCode: string;
  plateNumber: string;
  serviceType: string;
  scheduledDate: string;
  targetOdometerKm: number | null;
  status: VehicleMaintenanceRecordStatus;
  notes: string | null;
  completedAt: string | null;
  completedOdometerKm: number | null;
  createdAt: string;
  updatedAt: string;
};

export type VehicleMaintenanceRecordValues = {
  vehicleId: string;
  serviceType: string;
  scheduledDate: string;
  targetOdometerKm: string;
  status: VehicleMaintenanceRecordStatus;
  notes: string;
};

export type VehicleFormValues = {
  vehicleCode: string;
  plateNumber: string;
  vehicleType: VehicleType;
  model: string;
  photoPath: string;
  startingOdometerKm: string;
  currentOdometerKm: string;
  lastMaintenanceDate: string;
  lastMaintenanceOdometerKm: string;
  nextMaintenanceDate: string;
  nextMaintenanceOdometerKm: string;
  maintenanceType: string;
  status: VehicleStatus;
};
