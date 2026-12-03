import { useEffect, useRef, useState } from 'react';
import { useStore, DE_HH, MO_HH, TRUST_ENG, type State } from '../state/store';
import { MISSIONS } from '../data/missions';
import { go, type Route } from '../lib/router';
import { track } from '../lib/telemetry';

/* "Take me there": a guide cursor glides to the next thing to click, spotlights it, and waits.
   Clicking the highlighted element continues the guidance until the user arrives. */

type Cand = { sel: string; label: string };
const gearSetup: Cand[] = [{ sel: 'gear-setup', label: 'Click Setup' }, { sel: 'gear', label: 'Open the gear menu' }];
const backToApp: Cand[] = [{ sel: 'app-back', label: 'Back to the Private Wealth app' }];

export function nextSteps(goal: string, s: State, r: Route): Cand[] {
  const [p0, p1, p2, p3] = r.parts;
  const inSetup = p0 === 'setup'; const inApp = p0 !== 'setup' && p0 !== 'cut';
  const de = DE_HH(s); const mo = MO_HH(s); const trust = TRUST_ENG(s);
  const ask = (): Cand[] => (inSetup && (p1 === 'home' || !p1) ? [{ sel: 'setup-prompt', label: 'Type your request here, in your own words' }]
    : inSetup && p1 === 'agent' ? [{ sel: 'agent-input', label: 'Ask Agentforce here' }]
      : inSetup ? [{ sel: 'setup-home-tab', label: 'Go to Setup Home' }] : gearSetup);
  const agentNext = (): Cand[] => (inSetup && p1 === 'agent'
    ? [{ sel: 'agent-confirm', label: 'Review the draft, then Confirm' }, { sel: 'agent-rec', label: 'Pick this suggestion' }, { sel: 'agent-input', label: 'Reply here' }]
    : inSetup ? [{ sel: 'setup-agent-tab', label: 'Back to your Agentforce chat' }] : gearSetup);
  const toRecord = (id: string | undefined, label: string, tab: string, obj: string): Cand[] => {
    if (!id) return [];
    if (inSetup) return backToApp;
    if (p0 === 'o' && p1 === obj) return [{ sel: `row-${id}`, label }];
    return [{ sel: `tab-${tab}`, label: `Open ${tab}` }];
  };
  switch (goal) {
    case 'M1:setup': return inApp ? gearSetup : [];
    case 'M1:fields': case 'M2:ask': case 'M4:why': return ask();
    case 'M1:access': case 'M4:fix': return agentNext();
    case 'M1:page':
      if (p0 === 'r' && p1 === 'Account' && p2 === de?.Id) return [{ sel: 'gear-editpage', label: 'Choose Edit Page' }, { sel: 'gear', label: 'Open the gear menu' }];
      return toRecord(de?.Id, 'Open the Delaware Harrington Holdings LLC', 'Accounts', 'Account');
    case 'M2:add':
      if (inSetup && p1 === 'om' && p2 === 'Opportunity' && p3 === 'fields') return [{ sel: 'om-field-StageName', label: 'Open the Stage field' }];
      if (inSetup && p1 === 'om' && p2 === 'Opportunity') return [{ sel: 'om-fields', label: 'Open Fields & Relationships' }];
      if (inSetup && p1 === 'om') return [{ sel: 'om-Opportunity', label: 'Open Engagement' }];
      if (inSetup) return [{ sel: 'setup-om-tab', label: 'Open Object Manager' }];
      return gearSetup;
    case 'M2:path': return toRecord(trust?.Id, 'Open this engagement', 'Engagements', 'Opportunity');
    case 'M3:de': case 'M3:mo': {
      const rec = goal === 'M3:de' ? de : mo;
      if (p0 === 'r' && p2 === rec?.Id) {
        const fld = goal === 'M3:de' && rec?.Conflict_Review_Status__c === 'Cleared' ? 'Conflict_Review_Date__c' : 'Conflict_Review_Status__c';
        return [{ sel: `edit-${fld}`, label: fld === 'Conflict_Review_Date__c' ? 'Set the review date to today' : goal === 'M3:de' ? 'Set the status to Cleared' : 'Set the status to In Review' }];
      }
      return toRecord(rec?.Id, goal === 'M3:de' ? 'Open the Delaware one' : 'Open the Missouri one (parent: Harrington Logistics Group)', 'Accounts', 'Account');
    }
    case 'M3:report': return p0 === 'reports' ? [{ sel: 'new-report', label: 'Click New Report' }] : inSetup ? backToApp : [{ sel: 'tab-Reports', label: 'Open Reports' }];
    case 'M3:view': return p0 === 'reports' ? [{ sel: 'report-conflict', label: 'Open Dana\'s report' }] : inSetup ? backToApp : [{ sel: 'tab-Reports', label: 'Open Reports' }];
    case 'M4:audit': return inSetup ? [{ sel: 'nav-security', label: 'Security → View Setup Audit Trail' }] : gearSetup;
  }
  return [];
}
const NAV = /^(gear$|gear-setup|tab-|app-back|setup-home-tab|setup-om-tab|setup-agent-tab|om-Opportunity|om-fields|row-)/;

const CUR = 'M2 2 L2 23 L8 17.5 L12 27 L16 25.3 L12 16 L20 16 Z';
type View = { x: number; y: number; rect: DOMRect | null; label: string; phase: 'move' | 'hold' };

export function GuideCursor({ route }: { route: Route }) {
  const { s } = useStore();
  const [v, setV] = useState<View | null>(null);
  const st = useRef({ goal: '', chain: 0, sel: '', pos: { x: 120, y: window.innerHeight - 60 }, raf: 0, timer: 0 as any });
  const sRef = useRef(s); sRef.current = s; const rRef = useRef(route); rRef.current = route;

  const stop = () => { cancelAnimationFrame(st.current.raf); clearTimeout(st.current.timer); st.current.sel = ''; setV(null); };
  const find = (cands: Cand[]) => {
    for (const c of cands) {
      const el = document.querySelector(`[data-guide="${c.sel}"]`) as HTMLElement | null;
      if (el && el.getClientRects().length) return { el, c };
    }
    return null;
  };
  const run = () => {
    const S = sRef.current; const R = rRef.current;
    const m = MISSIONS[S.mission.index]; const g = m?.goals.find((x) => !x.done(S));
    if (!m || !g || `${m.id}:${g.id}` !== st.current.goal) return stop();
    if (R.parts[0] === 'cut') { window.dispatchEvent(new Event('mm-cut-hint')); return stop(); }
    const hit = find(nextSteps(st.current.goal, S, R));
    if (!hit) {
      if (st.current.chain === 0) { stop(); go(g.where(S)); }  // nothing on screen to point at: fall back to jumping there
      else stop();
      return;
    }
    hit.el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    setTimeout(() => {
      const r = hit.el.getBoundingClientRect();
      const to = { x: r.left + Math.min(r.width * 0.5, 60), y: r.top + r.height * 0.55 };
      const from = { ...st.current.pos }; const t0 = performance.now(); const dur = Math.min(1300, 550 + Math.hypot(to.x - from.x, to.y - from.y) * 0.6);
      const ctrl = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.18, y: (from.y + to.y) / 2 - Math.abs(to.x - from.x) * 0.12 };
      st.current.sel = hit.c.sel;
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / dur); const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const x = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * ctrl.x + e * e * to.x;
        const y = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * ctrl.y + e * e * to.y;
        st.current.pos = { x, y };
        setV({ x, y, rect: k >= 1 ? r : null, label: hit.c.label, phase: k >= 1 ? 'hold' : 'move' });
        if (k < 1) st.current.raf = requestAnimationFrame(step);
        else { clearTimeout(st.current.timer); st.current.timer = setTimeout(stop, 14000); }
      };
      st.current.raf = requestAnimationFrame(step);
    }, 260);
  };

  useEffect(() => {
    const onGuide = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      const S = sRef.current; const m = MISSIONS[S.mission.index]; const g = m?.goals.find((x) => !x.done(S));
      if (!m || !g) return;
      stop(); st.current.goal = `${m.id}:${g.id}`; st.current.chain = 0;
      if (d.x != null) st.current.pos = { x: d.x, y: d.y };
      track('nudge_followed', { mission: m.id, goal: g.id, what: `guide:${d.source || 'card'}` });
      run();
    };
    const onDown = (e: PointerEvent) => {
      const sel = st.current.sel; if (!sel) return;
      const el = document.querySelector(`[data-guide="${sel}"]`) as HTMLElement | null;
      const inside = el && el.contains(e.target as Node);
      const wasNav = NAV.test(sel);
      clearTimeout(st.current.timer); cancelAnimationFrame(st.current.raf); setV(null); st.current.sel = '';
      if (inside && wasNav && st.current.chain < 6) { st.current.chain += 1; setTimeout(run, 650); }
    };
    window.addEventListener('mm-guide', onGuide);
    window.addEventListener('pointerdown', onDown, true);
    return () => { window.removeEventListener('mm-guide', onGuide); window.removeEventListener('pointerdown', onDown, true); };
  }, []);
  useEffect(() => { const f = () => { if (v?.rect) setV(null); }; window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [v]);

  if (!v) return null;
  const R = v.rect; const pad = 6;
  return (<div className="mm-guide" aria-hidden>
    {R && <div className="mm-spot" style={{ left: R.left - pad, top: R.top - pad, width: R.width + pad * 2, height: R.height + pad * 2 }} />}
    {R && <div className="mm-guide-tip" style={{ left: Math.min(Math.max(12, R.left), window.innerWidth - 300), top: R.bottom + 14 > window.innerHeight - 70 ? R.top - 52 : R.bottom + 14 }}>
      <span className="dot" />{v.label}</div>}
    <svg className={`mm-gcur ${v.phase}`} style={{ left: v.x - 3, top: v.y - 2 }} width="26" height="32" viewBox="0 0 22 30"><path d={CUR} fill="#fff" stroke="#0b1f3f" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    {v.phase === 'hold' && <div className="mm-gclick" style={{ left: v.x, top: v.y }} />}
  </div>);
}

export function takeMeThere(ev?: { clientX: number; clientY: number } | null, source = 'card') {
  window.dispatchEvent(new CustomEvent('mm-guide', { detail: ev ? { x: ev.clientX, y: ev.clientY, source } : { source } }));
}
