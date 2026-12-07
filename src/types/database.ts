export type SiteMetrics = {
  id: number;
  total_routes: number;
  active_collections: number;
  total_distance_km: number;
  updated_at: string;
};

export type LandingMetrics = {
  total_routes: number;
  active_collections: number;
  total_distance_km: number;
};

export type FeatureCard = {
  id: string;
  title: string;
  description: string;
  icon_type: "route" | "collection" | "analytics";
  sort_order: number;
  created_at: string;
};

export type DashboardKpisRow = {
  id: number;
  todays_collection: number;
  total_barangay: number;
  total_complaint: number;
  waste_collected_kg: number;
  updated_at: string;
};

export type CollectionTrendRow = {
  id: string;
  collection_date: string;
  label: string;
  collections: number;
};

export type CollectionStatusRow = {
  id: string;
  status: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
  sort_order: number;
};

export type WeeklyScheduleRow = {
  id: string;
  day_label: string;
  date_label: string;
  barangay: string;
  status: string;
  sort_order: number;
};

export type AnnouncementRow = {
  id: string;
  title: string;
  content: string;
  subtitle: string;
  announcement_type: string;
  audience: string;
  publish_status: string;
  published_at: string | null;
  expires_at: string | null;
  archived_at: string | null;
  views: number;
  created_at: string;
  updated_at: string;
};

export type CollectionScheduleRow = {
  id: string;
  barangay: string;
  collection_date: string;
  route_id: string | null;
  vehicle_id: string | null;
  actual_distance_km: number;
  odometer_start_km: number | null;
  odometer_end_km: number | null;
  odometer_applied_at: string | null;
  time_start: string | null;
  time_end: string | null;
  driver: string | null;
  status: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DriverLocationRow = {
  schedule_id: string;
  driver_id: string;
  driver_name: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  updated_at: string;
  is_tracking: boolean;
};

export type BarangayRow = {
  id: string;
  name: string;
  population: number;
  status: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ComplaintRow = {
  id: string;
  resident_id: string | null;
  complaint_code: string;
  complainant_name: string;
  phone: string;
  barangay: string;
  issue: string;
  status: string;
  archived_at: string | null;
  filed_at: string;
  attachment_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ComplaintMessageRow = {
  id: string;
  complaint_id: string;
  sender_id: string;
  sender_role: "resident" | "admin";
  sender_name: string;
  message: string;
  created_at: string;
};

export type FeedbackRow = {
  id: string;
  user_id: string;
  user_name: string;
  user_role: "resident" | "driver";
  category: "Collection Service" | "Mobile App" | "Schedule" | "Other";
  message: string;
  rating: number | null;
  status: "new" | "reviewed";
  created_at: string;
};

export type GeneratedReportRow = {
  id: string;
  report_name: string;
  report_type: string;
  period_label: string;
  generated_by: string;
  generated_at: string;
  from_date: string;
  to_date: string;
  barangay_filter: string | null;
  created_at: string;
};

export type SystemUserRow = {
  id: string;
  user_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  phone: string;
  role: string;
  username: string;
  status: string;
  email_verified_at: string | null;
  archived_at: string | null;
  avatar_url: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RouteRow = {
  id: string;
  name: string;
  distance_km: number;
  status: string;
  route_code: string | null;
  barangay: string | null;
  area: string | null;
  driver_name: string | null;
  vehicle_id: string | null;
  estimated_minutes: number | null;
  created_at: string;
  archived_at: string | null;
};

export type RouteStopRow = {
  id: string;
  route_id: string;
  stop_order: number;
  name: string;
  description: string | null;
  latitude: number;
  longitude: number;
  status: string;
  created_at: string;
};

export type CollectionRow = {
  id: string;
  route_id: string | null;
  driver_name: string | null;
  status: string;
  started_at: string;
  completed_at: string | null;
};

export type DriverGarbageCollectionRow = {
  id: string;
  schedule_id: string | null;
  schedule_date: string;
  barangay: string;
  driver_id: string;
  collection_mode: "input" | "calculate";
  materials: Json;
  total_price: number;
  sack_count: number;
  total_kg: number;
  created_at: string;
};

export type MonthlyCollectionReportRow = {
  report_year: number;
  month_number: number;
  day_number: number;
  total_sacks: number;
  total_kg: number;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type VehicleMaintenanceScheduleRow = {
  route_id: string;
  maintenance_schedule: string;
  next_maintenance_date: string | null;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type VehicleMaintenanceHistoryRow = {
  id: string;
  route_id: string;
  service_date: string;
  description: string;
  created_by: string;
  created_at: string;
};

export type VehicleRow = {
  id: string;
  vehicle_code: string;
  plate_number: string;
  vehicle_type: "Small Truck" | "Large Truck" | "Other";
  model: string;
  photo_path: string | null;
  assigned_driver: string | null;
  starting_odometer_km: number;
  current_odometer_km: number;
  last_maintenance_date: string | null;
  last_maintenance_odometer_km: number | null;
  next_maintenance_date: string | null;
  next_maintenance_odometer_km: number | null;
  maintenance_type: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

export type VehicleMaintenanceRecordRow = {
  id: string;
  vehicle_id: string;
  maintenance_request_id: string | null;
  service_type: string;
  scheduled_date: string;
  target_odometer_km: number | null;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  notes: string | null;
  completed_at: string | null;
  completed_odometer_km: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type VehicleMaintenanceRequestRow = {
  id: string;
  vehicle_id: string;
  driver_id: string;
  driver_name: string;
  request_type: string;
  description: string;
  preferred_maintenance_month: string | null;
  status: "pending" | "approved" | "in_progress" | "completed" | "rejected";
  admin_note: string | null;
  scheduled_maintenance_date: string | null;
  reviewed_by: string | null;
  requested_at: string;
  updated_at: string;
};

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppSettingsRow = {
  id: number;
  system_name: string;
  system_tagline: string;
  timezone: string;
  date_format: string;
  time_format: string;
  language: string;
  items_per_page: number;
  maintenance_mode: boolean;
  session_timeout_minutes: number;
  enable_audit_log: boolean;
  email_notifications: boolean;
  push_notifications: boolean;
  complaint_alerts: boolean;
  schedule_reminders: boolean;
  auto_backup_enabled: boolean;
  backup_frequency: string;
  backup_retention_days: number;
  require_strong_password: boolean;
  two_factor_enabled: boolean;
  login_attempt_limit: number;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      site_metrics: {
        Row: SiteMetrics;
        Insert: Omit<SiteMetrics, "updated_at"> & { updated_at?: string };
        Update: Partial<SiteMetrics>;
        Relationships: [];
      };
      feature_cards: {
        Row: FeatureCard;
        Insert: Omit<FeatureCard, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<FeatureCard>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          full_name: string | null;
          role: string;
          email: string | null;
          phone: string;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          username?: string | null;
          full_name?: string | null;
          role?: string;
          email?: string | null;
          phone?: string;
          avatar_url?: string | null;
        };
        Update: {
          username?: string | null;
          full_name?: string | null;
          role?: string;
          email?: string | null;
          phone?: string;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      dashboard_kpis: {
        Row: DashboardKpisRow;
        Insert: Omit<DashboardKpisRow, "updated_at"> & { updated_at?: string };
        Update: Partial<DashboardKpisRow>;
        Relationships: [];
      };
      collection_trends: {
        Row: CollectionTrendRow;
        Insert: Omit<CollectionTrendRow, "id"> & { id?: string };
        Update: Partial<CollectionTrendRow>;
        Relationships: [];
      };
      collection_status_summary: {
        Row: CollectionStatusRow;
        Insert: Omit<CollectionStatusRow, "id"> & { id?: string };
        Update: Partial<CollectionStatusRow>;
        Relationships: [];
      };
      weekly_schedules: {
        Row: WeeklyScheduleRow;
        Insert: Omit<WeeklyScheduleRow, "id"> & { id?: string };
        Update: Partial<WeeklyScheduleRow>;
        Relationships: [];
      };
      announcements: {
        Row: AnnouncementRow;
        Insert: Omit<
          AnnouncementRow,
          "id" | "created_at" | "updated_at" | "views" | "archived_at"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          views?: number;
          subtitle?: string;
          announcement_type?: string;
          audience?: string;
          publish_status?: string;
          published_at?: string | null;
          expires_at?: string | null;
          archived_at?: string | null;
        };
        Update: Partial<AnnouncementRow>;
        Relationships: [];
      };
      collection_schedules: {
        Row: CollectionScheduleRow;
        Insert: Omit<
          CollectionScheduleRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "archived_at"
          | "vehicle_id"
          | "actual_distance_km"
          | "odometer_start_km"
          | "odometer_end_km"
          | "odometer_applied_at"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
          vehicle_id?: string | null;
          actual_distance_km?: number;
          odometer_start_km?: number | null;
          odometer_end_km?: number | null;
          odometer_applied_at?: string | null;
        };
        Update: Partial<CollectionScheduleRow>;
        Relationships: [];
      };
      driver_locations: {
        Row: DriverLocationRow;
        Insert: DriverLocationRow;
        Update: Partial<DriverLocationRow>;
        Relationships: [];
      };
      barangays: {
        Row: BarangayRow;
        Insert: Omit<BarangayRow, "id" | "created_at" | "updated_at" | "archived_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Update: Partial<BarangayRow>;
        Relationships: [];
      };
      complaints: {
        Row: ComplaintRow;
        Insert: Omit<
          ComplaintRow,
          "id" | "resident_id" | "created_at" | "updated_at" | "archived_at"
        > & {
          id?: string;
          resident_id?: string | null;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Update: Partial<ComplaintRow>;
        Relationships: [];
      };
      complaint_messages: {
        Row: ComplaintMessageRow;
        Insert: Omit<ComplaintMessageRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<ComplaintMessageRow>;
        Relationships: [];
      };
      feedback: {
        Row: FeedbackRow;
        Insert: Omit<FeedbackRow, "id" | "status" | "created_at"> & {
          id?: string;
          status?: FeedbackRow["status"];
          created_at?: string;
        };
        Update: Partial<FeedbackRow>;
        Relationships: [];
      };
      generated_reports: {
        Row: GeneratedReportRow;
        Insert: Omit<GeneratedReportRow, "id" | "created_at" | "generated_at"> & {
          id?: string;
          created_at?: string;
          generated_at?: string;
        };
        Update: Partial<GeneratedReportRow>;
        Relationships: [];
      };
      system_users: {
        Row: SystemUserRow;
        Insert: Omit<
          SystemUserRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "last_login_at"
          | "email_verified_at"
          | "archived_at"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          phone?: string;
          status?: string;
          email_verified_at?: string | null;
          archived_at?: string | null;
          avatar_url?: string | null;
          last_login_at?: string | null;
        };
        Update: Partial<SystemUserRow>;
        Relationships: [];
      };
      routes: {
        Row: RouteRow;
        Insert: Omit<RouteRow, "id" | "created_at" | "archived_at"> & {
          id?: string;
          created_at?: string;
          archived_at?: string | null;
          route_code?: string | null;
          barangay?: string | null;
          area?: string | null;
          driver_name?: string | null;
          vehicle_id?: string | null;
          estimated_minutes?: number | null;
        };
        Update: Partial<RouteRow>;
        Relationships: [];
      };
      route_stops: {
        Row: RouteStopRow;
        Insert: Omit<RouteStopRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
          description?: string | null;
        };
        Update: Partial<RouteStopRow>;
        Relationships: [];
      };
      collections: {
        Row: CollectionRow;
        Insert: Omit<CollectionRow, "id" | "started_at"> & {
          id?: string;
          started_at?: string;
          route_id?: string | null;
          driver_name?: string | null;
          completed_at?: string | null;
        };
        Update: Partial<CollectionRow>;
        Relationships: [];
      };
      driver_garbage_collections: {
        Row: DriverGarbageCollectionRow;
        Insert: Omit<
          DriverGarbageCollectionRow,
          "id" | "created_at" | "sack_count" | "total_kg"
        > & {
          id?: string;
          created_at?: string;
          sack_count?: number;
          total_kg?: number;
        };
        Update: Partial<DriverGarbageCollectionRow>;
        Relationships: [];
      };
      monthly_collection_reports: {
        Row: MonthlyCollectionReportRow;
        Insert: Omit<
          MonthlyCollectionReportRow,
          "created_at" | "updated_at" | "total_sacks"
        > & {
          created_at?: string;
          updated_at?: string;
          total_sacks?: number;
        };
        Update: Partial<MonthlyCollectionReportRow>;
        Relationships: [];
      };
      vehicle_maintenance_schedules: {
        Row: VehicleMaintenanceScheduleRow;
        Insert: Omit<VehicleMaintenanceScheduleRow, "created_at" | "updated_at"> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<VehicleMaintenanceScheduleRow>;
        Relationships: [];
      };
      vehicle_maintenance_history: {
        Row: VehicleMaintenanceHistoryRow;
        Insert: Omit<VehicleMaintenanceHistoryRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<VehicleMaintenanceHistoryRow>;
        Relationships: [];
      };
      vehicles: {
        Row: VehicleRow;
        Insert: Omit<
          VehicleRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "last_maintenance_odometer_km"
          | "next_maintenance_odometer_km"
          | "photo_path"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          last_maintenance_odometer_km?: number | null;
          next_maintenance_odometer_km?: number | null;
          photo_path?: string | null;
        };
        Update: Partial<VehicleRow>;
        Relationships: [];
      };
      vehicle_maintenance_records: {
        Row: VehicleMaintenanceRecordRow;
        Insert: Omit<
          VehicleMaintenanceRecordRow,
          | "id"
          | "maintenance_request_id"
          | "created_at"
          | "updated_at"
          | "completed_at"
          | "completed_odometer_km"
        > & {
          id?: string;
          maintenance_request_id?: string | null;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
          completed_odometer_km?: number | null;
        };
        Update: Partial<VehicleMaintenanceRecordRow>;
        Relationships: [];
      };
      vehicle_maintenance_requests: {
        Row: VehicleMaintenanceRequestRow;
        Insert: Omit<
          VehicleMaintenanceRequestRow,
          | "id"
          | "requested_at"
          | "updated_at"
          | "reviewed_by"
          | "admin_note"
          | "scheduled_maintenance_date"
          | "preferred_maintenance_month"
          | "status"
        > & {
          id?: string;
          requested_at?: string;
          updated_at?: string;
          reviewed_by?: string | null;
          admin_note?: string | null;
          scheduled_maintenance_date?: string | null;
          preferred_maintenance_month?: string | null;
          status?: VehicleMaintenanceRequestRow["status"];
        };
        Update: Partial<VehicleMaintenanceRequestRow>;
        Relationships: [];
      };
      app_settings: {
        Row: AppSettingsRow;
        Insert: Omit<AppSettingsRow, "updated_at"> & { updated_at?: string };
        Update: Partial<AppSettingsRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_landing_metrics: {
        Args: Record<string, never>;
        Returns: LandingMetrics[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export const DEFAULT_FEATURES: FeatureCard[] = [
  {
    id: "1",
    title: "Route Management",
    description:
      "Plan and optimize waste collection routes across Jasaan. Assign drivers, set schedules, and monitor route performance in real time.",
    icon_type: "route",
    sort_order: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "2",
    title: "Collection Monitoring",
    description:
      "Track real-time collection activities, driver performance, and vehicle status. Ensure timely and efficient waste pickup across all barangays.",
    icon_type: "collection",
    sort_order: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "3",
    title: "Reporting & Analytics",
    description:
      "Generate comprehensive reports on collection efficiency, route coverage, and environmental impact. Make data-driven decisions for a cleaner community.",
    icon_type: "analytics",
    sort_order: 3,
    created_at: new Date().toISOString(),
  },
];
