DO $$
DECLARE
  service_location_type text;
  has_total_price boolean;
  has_total_price_minor boolean;
BEGIN
  SELECT data_type
  INTO service_location_type
  FROM information_schema.columns
  WHERE table_schema = current_schema()
    AND table_name = 'booking'
    AND column_name = 'service_location_id';

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'booking'
      AND column_name = 'totalPrice'
  ) INTO has_total_price;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'booking'
      AND column_name = 'total_price_minor'
  ) INTO has_total_price_minor;

  IF has_total_price_minor AND service_location_type IS NOT NULL
     AND service_location_type <> 'uuid' THEN
    RAISE EXCEPTION 'booking has both total_price_minor and a non-UUID service_location_id; inspect these columns before repairing';
  ELSIF NOT has_total_price_minor AND has_total_price
        AND (service_location_type IS NULL OR service_location_type = 'uuid') THEN
    ALTER TABLE booking RENAME COLUMN "totalPrice" TO total_price_minor;
  ELSIF NOT has_total_price_minor AND NOT has_total_price
        AND service_location_type = 'integer' THEN
    ALTER TABLE booking RENAME COLUMN service_location_id TO total_price_minor;
  ELSIF NOT has_total_price_minor AND NOT has_total_price THEN
    RAISE EXCEPTION 'Could not identify the original booking price column; no changes made';
  ELSIF has_total_price THEN
    RAISE EXCEPTION 'booking has both totalPrice and total_price_minor; inspect before repairing';
  END IF;

  IF service_location_type IS NULL OR (NOT has_total_price_minor AND service_location_type = 'integer') THEN
    ALTER TABLE booking ADD COLUMN service_location_id uuid;
  ELSIF service_location_type <> 'uuid' THEN
    RAISE EXCEPTION 'booking.service_location_id has unexpected type: %', service_location_type;
  END IF;
END $$;
