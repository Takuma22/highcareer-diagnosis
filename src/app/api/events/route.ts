const collector = "https://docs.google.com/forms/d/e/1FAIpQLScKQFCiDBcQRHfUK77SdI4p-tKNmmAEhn2ZDZJlFPqDS5hThg/formResponse";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const allowed = /^(view|input|start|q([1-9]|1[0-9]|2[0-8])|complete|result|booking)$/;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!host || (origin !== `https://${host}` && origin !== `http://${host}`) ||
      request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 403 });
  }
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 150) return new Response(null, {status: 413});
  const data = await request.json().catch(() => null);
  if (typeof data?.id !== "string" || typeof data.event !== "string" ||
      !uuid.test(data.id) || !allowed.test(data.event)) {
    return new Response(null, { status: 400 });
  }

  // Only the random flow ID and an allowlisted step leave this endpoint.
  const body = new URLSearchParams({
    "entry.203874152": data.id,
    "entry.1890959618": data.event,
  });
  try {
    const res = await fetch(collector, {
      method: "POST", body, redirect: "error", signal: AbortSignal.timeout(8000),
    });
    await res.body?.cancel();
    if (res.ok) return new Response(null, { status: 204 });
  } catch {
    // Analytics failures must never interrupt the questionnaire.
  }
  return new Response(null, { status: 502 });
}
