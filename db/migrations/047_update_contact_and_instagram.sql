UPDATE public.cms_pages AS cms
SET
  body = jsonb_set(
    jsonb_set(
      COALESCE(cms.body, '{}'::jsonb),
      '{contact,email}',
      to_jsonb('info@whiteimpact.org'::text),
      TRUE
    ),
    '{socialLinks,instagram}',
    to_jsonb('https://www.instagram.com/whiteimpact_ng/'::text),
    TRUE
  ),
  updated_at = NOW()
WHERE cms.page_key = 'site-settings';

UPDATE public.cms_pages AS cms
SET
  body = jsonb_set(
    COALESCE(cms.body, '{}'::jsonb),
    '{connect,0}',
    to_jsonb('info@whiteimpact.org'::text),
    TRUE
  ),
  updated_at = NOW()
WHERE cms.page_key = 'footer'
  AND jsonb_typeof(cms.body->'connect') = 'array'
  AND jsonb_array_length(cms.body->'connect') > 0;
