UPDATE public.impact_metrics
SET
  label = CASE metric_key
    WHEN 'protection_response' THEN 'Community reaching'
    ELSE label
  END,
  sort_order = CASE metric_key
    WHEN 'education_access' THEN 1
    WHEN 'digital_opportunity' THEN 2
    WHEN 'civic_participation' THEN 3
    WHEN 'protection_response' THEN 4
    ELSE sort_order
  END,
  updated_at = NOW()
WHERE metric_key IN (
  'education_access',
  'digital_opportunity',
  'civic_participation',
  'protection_response'
);
