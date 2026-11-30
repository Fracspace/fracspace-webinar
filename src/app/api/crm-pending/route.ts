import { NextRequest, NextResponse } from "next/server";
import { getRegistration } from "@/lib/registrations";
import { sendLeadToCrm } from "@/lib/crm";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { orderId, name, email, phone } = body as {
      orderId?: string;
      name?: string;
      email?: string;
      phone?: string;
    };

    if (orderId) {
      const row = await getRegistration(orderId);
      if (row) {
        // Never send already-paid users to the pre-registered/unpaid CRM list
        if (row.status === "paid") {
          return NextResponse.json({ ok: true, skipped: true });
        }

        await sendLeadToCrm({
          name: row.name,
          mobile: row.phone,
          email: row.email,
          paymentStatus: "pending",
        });

        return NextResponse.json({ ok: true });
      }
    }

    if (name && email && phone) {
      await sendLeadToCrm({
        name,
        mobile: phone,
        email,
        paymentStatus: "pending",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Missing orderId or contact details." }, { status: 400 });
  } catch (err) {
    console.warn("Error in /api/crm-pending:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
