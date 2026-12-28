/** Notification layer. With RESEND_API_KEY set, emails go via Resend; otherwise events are logged (demo mode). */
export async function notify(event: string, payload: Record<string, unknown>, to?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) { console.info(`[notify:demo] ${event}`, JSON.stringify(payload)); return { delivered: false, mode: "log" as const }; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM || "alerts@example.com", to, subject: `[${event}]`, text: JSON.stringify(payload, null, 2) }),
    });
    return { delivered: res.ok, mode: "email" as const };
  } catch {
    return { delivered: false, mode: "email" as const };
  }
}
