/* Anonymous, batched usage events -> Salesforce (Apex REST on a Salesforce Site).
   Typed prompt text is never sent; only matched intent ids. */
const URL_ = (import.meta as any).env?.VITE_TELEMETRY_URL as string | undefined;
const key = (() => {
  let k = sessionStorage.getItem('mm_session');
  if (!k) { k = crypto.randomUUID(); sessionStorage.setItem('mm_session', k); }
  return k;
})();
const campaign = new URLSearchParams(location.search).get('ref') || 'direct';
const t0 = Date.now();
let q: any[] = [];
const ALLOWED = new Set(['session_start', 'page_view', 'goal_complete', 'mission_complete', 'nudge_shown', 'nudge_followed',
  'boundary_hit', 'agent_prompt', 'agent_offscript', 'session_end', 'wrong_click', 'step_assist', 'state', 'record_edit']);

export function track(type: string, d: Record<string, any> = {}) {
  if (!ALLOWED.has(type)) return;
  const e = { type, mission: d.mission ?? null, goal: d.goal ?? d.flag ?? null,
    page: (d.page ?? location.hash.slice(1)).slice(0, 120), intent: d.intent ?? null, elapsed: Math.round((Date.now() - t0) / 1000),
    at: new Date().toISOString(), detail: d.what ?? d.obj ?? null };
  q.push(e);
  if (q.length >= 25) flush();
}
export function flush(final = false) {
  if (!URL_ || !q.length) { q = final ? [] : q; return; }
  const body = JSON.stringify({ sessionKey: key, campaign, browser: navigator.userAgent.slice(0, 120), events: q.splice(0, 200) });
  try {
    if (!navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain' }))) {
      fetch(URL_, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'no-cors' }).catch(() => {});
    }
  } catch { /* never break the sandbox */ }
}
setInterval(() => flush(), 10000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { track('session_end'); flush(true); } });
export const sessionKey = key;
