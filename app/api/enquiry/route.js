// POST /api/enquiry — receives the enquiry form.
//
// It forwards valid enquiries as JSON to the webhook in ENQUIRY_WEBHOOK_URL
// (a form service, CRM, Zapier/Make hook, email relay…; set it in the
// hosting environment or .env.local). Until that is set it answers 503
// "not_configured", and the form tells the visitor honestly that the
// message wasn't delivered. Nothing is stored here.
//
// Response: { ok: true } · 400 { error: "invalid", fields } · 503 { error: "not_configured" } · 502 { error: "upstream" }
import { validateEnquiry } from "@/lib/enquiry";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  // a hidden field only bots fill in: accept quietly, send nothing
  if (body?.website) return Response.json({ ok: true });

  const fields = validateEnquiry(body || {});
  if (Object.keys(fields).length) return Response.json({ error: "invalid", fields }, { status: 400 });

  const webhook = process.env.ENQUIRY_WEBHOOK_URL;
  if (!webhook) return Response.json({ error: "not_configured" }, { status: 503 });

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: body.name.trim(),
        email: body.email.trim(),
        company: (body.company || "").trim(),
        type: body.type,
        message: body.message.trim(),
        source: "scoopa-website",
        receivedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return Response.json({ error: "upstream" }, { status: 502 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "upstream" }, { status: 502 });
  }
}
