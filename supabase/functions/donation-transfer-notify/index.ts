import {
  audit,
  cleanString,
  getServiceClient,
  htmlEscape,
  json,
  normalizeEmail,
  parseBody,
  rateLimit,
  sendEmail,
  validateEmail,
} from "../_shared/common.ts";

const referencePattern = /^WII-[A-Za-z0-9-]{8,72}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json(req, 204, {});
  if (req.method !== "POST") return json(req, 405, { success: false, message: "Method not allowed." });
  if (!rateLimit(req, "donation-transfer-notify", 10, 60 * 60 * 1000)) {
    return json(req, 429, { success: false, message: "Too many transfer notifications. Please try again later." });
  }

  const body = await parseBody(req);
  const reference = cleanString(body.reference, 80);
  const email = normalizeEmail(body.email);
  if (!referencePattern.test(reference) || !validateEmail(email)) {
    return json(req, 400, { success: false, message: "A valid donation reference and email address are required." });
  }

  try {
    const client = getServiceClient();
    const { data: donation, error: lookupError } = await client.from("donations")
      .select("id, reference, full_name, email, amount_naira, program_area, payment_provider, payment_status, status")
      .eq("reference", reference)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!donation || normalizeEmail(donation.email) !== email) {
      return json(req, 404, { success: false, message: "Donation could not be found. Check the reference and email address." });
    }
    if (
      donation.payment_provider !== "bank_transfer" ||
      donation.status !== "pending" ||
      donation.payment_status !== "pending"
    ) {
      return json(req, 409, { success: false, message: "This donation is not awaiting transfer verification." });
    }

    const { data: previousNotice, error: noticeLookupError } = await client.from("audit_logs")
      .select("metadata")
      .eq("entity_type", "donations")
      .eq("entity_id", String(donation.id))
      .eq("action", "donation.transfer_notify")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (noticeLookupError) throw noticeLookupError;
    if (previousNotice?.metadata?.emailSent === true) {
      return json(req, 200, {
        success: true,
        alreadyNotified: true,
        message: "Our team has already been notified about this transfer.",
      });
    }

    let emailSent = false;
    try {
      const emailResult = await sendEmail({
        to: Deno.env.get("STAFF_EMAIL") || "info@whiteimpactinitiative.org",
        subject: `Bank transfer reported - ${reference}`,
        html: `<p>A donor reported sending a bank transfer.</p><p><strong>Reference:</strong> ${htmlEscape(reference)}</p><p><strong>Donor:</strong> ${htmlEscape(donation.full_name)} (${htmlEscape(donation.email)})</p><p><strong>Amount:</strong> ₦${Number(donation.amount_naira || 0).toLocaleString()}</p><p><strong>Program:</strong> ${htmlEscape(donation.program_area || "Not specified")}</p><p>Please verify receipt against the bank records before approving this donation.</p>`,
      });
      emailSent = !emailResult.skipped;
    } catch (error) {
      console.error("Donation transfer notification email failed.", error);
    }

    await audit(req, client, {
      action: "donation.transfer_notify",
      entityType: "donations",
      entityId: donation.id,
      summary: `Transfer reported for donation ${reference}`,
      metadata: { emailSent },
    });

    if (!emailSent) {
      return json(req, 503, {
        success: false,
        message: "Your transfer was recorded, but our team could not be notified automatically. Please contact us with your donation reference.",
      });
    }

    return json(req, 200, {
      success: true,
      alreadyNotified: false,
      message: "Our team has been notified. Your donation remains pending until the transfer is verified.",
    });
  } catch (error) {
    console.error("Donation transfer notification failed.", error);
    return json(req, 500, {
      success: false,
      message: "We could not notify the team automatically. If you already submitted the transfer, please contact us with your donation reference.",
    });
  }
});
