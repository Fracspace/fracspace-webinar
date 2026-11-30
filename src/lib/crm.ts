import "server-only";

const NEODOVE_BEFORE_PAYMENT_URL =
  "https://93e439f6-9449-4aae-ac0e-e15cf786d804.neodove.com/integration/custom/8a3feeef-de57-4def-9cb1-8c2b6b694593/leads";

const NEODOVE_AFTER_PAYMENT_URL =
  "https://93e439f6-9449-4aae-ac0e-e15cf786d804.neodove.com/integration/custom/4d69a9c0-5b35-4fbb-a343-08141598307b/leads";

export interface CrmLeadInput {
  name: string;
  mobile: string; // 10-digit or 91XXXXXXXXXX Indian mobile number
  email: string;
  paymentStatus: "pending" | "completed";
}

/**
 * Sends registration form details to the respective Neodove CRM campaign:
 * - Before payment (pending): NEODOVE_BEFORE_PAYMENT_URL
 * - After payment (completed): NEODOVE_AFTER_PAYMENT_URL
 * Never throws so CRM outages or timeouts do not block payment checkout.
 */
export async function sendLeadToCrm({
  name,
  mobile,
  email,
  paymentStatus,
}: CrmLeadInput): Promise<void> {
  const url =
    paymentStatus === "completed"
      ? (process.env.NEODOVE_CRM_PAID_URL || NEODOVE_AFTER_PAYMENT_URL).trim()
      : (process.env.NEODOVE_CRM_URL || NEODOVE_BEFORE_PAYMENT_URL).trim();

  // Ensure 10-digit numeric mobile
  const digits = mobile.replace(/\D/g, "");
  const mobile10 = digits.length > 10 ? digits.slice(-10) : digits;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: name.trim(),
        mobile: Number(mobile10),
        email: email.trim().toLowerCase(),
        "Payment status": paymentStatus,
        detail: paymentStatus,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.warn(`[CRM] Neodove (${paymentStatus}) returned status ${res.status}: ${text}`);
    } else {
      console.log(`[CRM] Lead sent (${paymentStatus}) to Neodove for ${email}`);
    }
  } catch (err) {
    console.warn(`[CRM] Failed to send lead (${paymentStatus}) to Neodove:`, err);
  }
}
