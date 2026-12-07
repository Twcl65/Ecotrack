-- Public landing-page totals derived from current operational tables.
-- Exposes aggregate values only; collection schedule rows remain private.
CREATE OR REPLACE FUNCTION public.get_landing_metrics()
RETURNS TABLE (
  total_routes BIGINT,
  active_collections BIGINT,
  total_distance_km NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    (
      SELECT count(*)
      FROM public.routes AS route
      WHERE route.archived_at IS NULL
    ),
    (
      SELECT count(*)
      FROM public.collection_schedules AS schedule
      WHERE schedule.archived_at IS NULL
        AND schedule.status = 'ongoing'
    ),
    COALESCE(
      (
        SELECT sum(route.distance_km)
        FROM public.routes AS route
        WHERE route.archived_at IS NULL
      ),
      0
    )::NUMERIC;
$function$;

REVOKE ALL ON FUNCTION public.get_landing_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_landing_metrics() TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
