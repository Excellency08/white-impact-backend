# White Impact Edge Functions

Prepared Supabase Edge Function sources for the Supabase-only migration.

Required Edge secrets:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`
- `ALLOWED_ORIGINS` or `CORS_ORIGIN`
- `FRONTEND_URL`
- `SITE_URL`
- `RESEND_API_KEY`
- `FROM_EMAIL`
- `STAFF_EMAIL`
- `SEND_EMAILS`
- `MOCK_EMAIL`

Prepared functions:

- `contact-submit`
- `volunteer-submit`
- `newsletter`
- `analytics-events`
- `donation-receipt-access`
- `donation-submit`
- `donation-transfer-notify`
- `donation-receipt-submit`
- `donation-approve`

The public submission/event functions are configured for anonymous invocation
because they perform their own validation and rate checks before privileged
server-side writes. `donation-receipt-access` requires an authenticated admin
JWT and returns only a short-lived private Storage signed URL.

Donation submission, receipt upload, and approval are privileged server-side
workflows. They preserve bank transfer details, private receipt Storage, role
checks, audit logging, and optional email delivery without exposing secrets to
the browser. The former Express donation routes are retired; historical local
receipt files remain available only as rollback data.

After a donor reports a bank transfer, `donation-transfer-notify` verifies the
donation reference and email before notifying staff. Repeated notifications
after a successful email are treated as already sent.
