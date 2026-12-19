/* Keep the existing news destination and records while renaming its CMS label. */

UPDATE public.cms_pages AS cms
SET
  body = jsonb_set(
    cms.body,
    '{explore}',
    COALESCE(
      (
        SELECT jsonb_agg(
          to_jsonb(
            CASE
              WHEN item.label = 'Insights' THEN 'News'
              ELSE item.label
            END
          )
          ORDER BY item.ordinality
        )
        FROM jsonb_array_elements_text(cms.body->'explore') WITH ORDINALITY AS item(label, ordinality)
        WHERE item.label <> 'Insights'
          OR NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(cms.body->'explore') AS existing(label)
            WHERE existing.label = 'News'
          )
      ),
      '[]'::jsonb
    ),
    TRUE
  ),
  updated_at = NOW()
WHERE cms.page_key = 'footer'
  AND jsonb_typeof(cms.body->'explore') = 'array'
  AND cms.body->'explore' ? 'Insights';
