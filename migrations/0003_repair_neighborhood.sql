-- Additive: renters now type a neighborhood name instead of choosing a listed property.
-- Street address continues to use the existing street_address column.

ALTER TABLE repair_requests ADD COLUMN neighborhood TEXT NOT NULL DEFAULT '';

UPDATE repair_requests
SET neighborhood = property_name
WHERE neighborhood = ''
  AND property_name IS NOT NULL
  AND TRIM(property_name) != '';
