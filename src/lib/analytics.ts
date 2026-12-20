type FlowEvent = "view" | "input" | "start" | `q${number}` | "complete" | "result" | "booking";

const storageKey = "diagnosis.flowId";
let flowId: string | undefined;
const sent = new Set<FlowEvent>();

export function resetFlow() {
  sent.clear();
  flowId = undefined;
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Storage can be disabled in private browsers.
  }
}

function getFlowId() {
  if (flowId) return flowId;
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved)) {
      flowId = saved;
      return flowId;
    }
  } catch {
    // Use memory for this page session.
  }
  flowId = crypto.randomUUID();
  try {
    sessionStorage.setItem(storageKey, flowId);
  } catch {
    // In-memory tracking still works across client-side navigation.
  }
  return flowId;
}

export async function track(event: FlowEvent) {
  if (typeof window === "undefined" || sent.has(event)) return;
  if (process.env.NEXT_PUBLIC_TRACK_LOCAL !== "1" &&
    /^(localhost|127\.[\d.]+|0\.0\.0\.0|\[::1\]|.+\.localhost)$/.test(window.location.hostname)) return;

  let id: string | undefined;
  try {
    id = getFlowId();
    sent.add(event);
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      body: JSON.stringify({ id, event }),
      keepalive: true,
    });
    if (!response.ok && flowId === id) sent.delete(event);
  } catch {
    if (flowId === id) sent.delete(event);
  }
}
