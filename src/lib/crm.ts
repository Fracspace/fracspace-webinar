import "server-only";

const DEFAULT_NEODOVE_CRM_URL =
  "https://93e439f6-9449-4aae-ac0e-e15cf786d804.neodove.com/integration/custom/7a25883f-21d8-47a5-a2b3-cd0bf3387ea2/leads";

export interface CrmLeadInput {
  name: string;
  mobile: string; // 10-digit or 91XXXXXXXXXX Indian mobile number
  email: string;
  paymentStatus: "pending" | "completed";
  isUpdate?: boolean;
}

/**
 * Sends or updates registration form details in the Neodove CRM webhook.
 * - On initial registration: POST to /leads with detail = "pending"
 * - On payment completion: POST to /leads?update=true with detail = "completed"
 * Never throws so CRM outages or timeouts do not block payment checkout.
 */
export async function sendLeadToCrm({
  name,
  mobile,
  email,
  paymentStatus,
  isUpdate = false,
}: CrmLeadInput): Promise<void> {
  const baseUrl = (process.env.NEODOVE_CRM_URL || DEFAULT_NEODOVE_CRM_URL).trim();
  const url = isUpdate
    ? `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}update=true`
    : baseUrl;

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
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.warn(`[CRM] Neodove (${paymentStatus}) returned status ${res.status}: ${text}`);
    } else {
      console.log(`[CRM] Lead ${isUpdate ? "updated" : "sent"} (${paymentStatus}) for ${email}`);
    }
  } catch (err) {
    console.warn(`[CRM] Failed to send lead (${paymentStatus}) to Neodove:`, err);
  }
}
