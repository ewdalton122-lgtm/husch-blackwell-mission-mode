import { useEffect, useRef, useState } from 'react';
import { useStore, useTick } from '../state/store';
import { MISSIONS } from '../data/missions';
import { go, type Route } from '../lib/router';
import { track } from '../lib/telemetry';
import { Icon } from './Icon';
import { takeMeThere } from './Guide';

const BASE = import.meta.env.BASE_URL;
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/* ---------------- Director: progress + nudge ladder ---------------- */
export function Director({ route }: { route: Route }) {
  const { s, d, act } = useStore();
  const lvl = useRef(0); const lastGoal = useRef(''); const announced = useRef(-1); const active = useRef(Date.now());
  useEffect(() => {
    const f = () => { active.current = Date.now(); };
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => window.addEventListener(t, f, { passive: true }));
    return () => ['pointerdown', 'keydown', 'wheel'].forEach((t) => window.removeEventListener(t, f));
  }, []);
  const m = MISSIONS[s.mission.index];
  useEffect(() => { d({ t: 'visit', route: route.path }); }, [route.path]);
  useEffect(() => { // mission briefing arrives as a notification
    if (!s.started || !m || announced.current === s.mission.index) return;
    announced.current = s.mission.index;
    act.note({ from: m.from, title: `Mission ${s.mission.index + 1}: ${m.title}`, body: m.brief, to: m.goals[0].where(s) });
    act.toast({ kind: 'info', title: `New message from ${m.from.split(',')[0]}`, body: m.brief.length > 140 ? m.brief.slice(0, 137) + '…' : m.brief });
    track('session_start', { mission: m.id });
  }, [s.started, s.mission.index]);
  useTick(1000, () => {
    if (!s.started || s.finished || !m) return;
    for (const g of m.goals) {
      const key = `${m.id}:${g.id}`;
      if (g.done(s) && !s.mission.done.includes(key)) {
        d({ t: 'goalDone', goal: key }); track('goal_complete', { mission: m.id, goal: g.id }); lvl.current = 0;
        const next = m.goals.find((x) => !x.done(s));
        if (next) act.toast({ kind: 'success', title: 'Goal complete', body: `Next: ${next.text}` });
      }
    }
    if (m.goals.every((g) => g.done(s))) {
      track('mission_complete', { mission: m.id });
      act.toast({ kind: 'success', title: `Mission ${s.mission.index + 1} complete: ${m.title}`, body: m.debrief });
      if (s.mission.index + 1 >= MISSIONS.length) { d({ t: 'nextMission' }); setTimeout(() => d({ t: 'finish' }), 2500); }
      else d({ t: 'nextMission' });
      return;
    }
    const g = m.goals.find((x) => !x.done(s))!;
    if (lastGoal.current !== g.id) { lastGoal.current = g.id; lvl.current = 0; }
    if (route.parts[0] === 'cut') return; // cutscenes have their own hint pulse
    if (Date.now() - active.current < 9000) return;   // they're busy; don't interrupt
    const since = (Date.now() - s.mission.goalAt) / 1000; const off = !g.zone.test(route.path);
    const where = g.where(s);
    if (lvl.current === 0 && (since > 45 || (off && since > 25))) {
      lvl.current = 1; track('nudge_shown', { mission: m.id, goal: g.id, what: 'bell' }); d({ t: 'nudge' });
      act.note({ from: m.from, title: 'Quick check-in', body: `Any update? Next up: ${g.text.toLowerCase()}.`, to: where });
    } else if (lvl.current === 1 && since > 80) {
      lvl.current = 2; track('nudge_shown', { mission: m.id, goal: g.id, what: 'toast' }); d({ t: 'nudge' });
      act.toast({ kind: 'warning', title: `Next step: ${g.text}`, body: g.hint, action: { label: 'Take me there', to: where } });
    } else if (lvl.current === 2 && since > 120) {
      lvl.current = 3; track('nudge_shown', { mission: m.id, goal: g.id, what: 'agent' }); d({ t: 'nudge' });
      d({ t: 'agentSay', msg: { from: 'agent', text: `Exploring is great. Whenever you're ready, the next step is: ${g.text}. Want me to take you there?`, to: where, cta: 'Take me there' } });
      d({ t: 'agent', open: true });
    }
  });
  return null;
}

/* ---------------- Mission card ---------------- */
export function MissionCard() {
  const { s } = useStore(); const [min, setMin] = useState(false); const [hint, setHint] = useState(false); const [, tick] = useState(0);
  useTick(1000, () => tick((x) => x + 1));
  const m = MISSIONS[s.mission.index]; if (!s.started || !m || s.finished) return null;
  const g = m.goals.find((x) => !x.done(s));
  return (<div className={`mm-mission ${min ? 'min' : ''}`} role="complementary" aria-label="Mission">
    <div className="hd" onClick={() => setMin(!min)} style={{ cursor: 'pointer' }}><span className="k">MISSION {s.mission.index + 1} / {MISSIONS.length}</span><span>{min ? m.title : ''}</span>
      <span style={{ opacity: .7 }}>{min ? '▸' : '▾'}</span><span className="clock" title="Time on this mission">{mmss((Date.now() - s.mission.missionStart) / 1000)}</span></div>
    <div className="bd"><h5>{m.title}</h5>
      {m.goals.map((x) => <div key={x.id} className={`g ${x.done(s) ? 'ok' : x === g ? 'cur' : ''}`}>{x.done(s) ? '✓' : x === g ? '▸' : '○'} <span>{x.text}</span></div>)}
      {hint && g && <div className="hint">💡 {g.hint}</div>}
      <div className="ft"><button onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button>
        {g && <button onClick={(e) => takeMeThere(e, 'card')}>Take me there</button>}</div></div></div>);
}

/* ---------------- toasts ---------------- */
export function Toasts() {
  const { s, d } = useStore();
  useEffect(() => { const t = s.toasts.map((x) => setTimeout(() => d({ t: 'dismissToast', id: x.id }), x.action ? 12000 : 6000)); return () => t.forEach(clearTimeout); }, [s.toasts]);
  return (<div className="mm-toasts" aria-live="polite">{s.toasts.map((x) => (<div key={x.id} className={`mm-toast ${x.kind}`}><Icon n={x.kind === 'success' ? 'success' : x.kind === 'warning' ? 'warning' : x.kind === 'error' ? 'error' : 'info'} cls="lg" />
    <div><b>{x.title}</b>{x.body && <div>{x.body}</div>}{x.action && <a onClick={(e) => { d({ t: 'nudge', followed: true }); d({ t: 'dismissToast', id: x.id }); takeMeThere(e, 'toast'); }}>{x.action.label} →</a>}</div>
    <button className="x" onClick={() => d({ t: 'dismissToast', id: x.id })} aria-label="Close"><Icon n="close" /></button></div>))}</div>);
}

/* ---------------- Agentforce dock (sandbox guide) ---------------- */
export function AgentDock() {
  const { s, d } = useStore(); const [t, setT] = useState('');
  if (!s.agentOpen) return null;
  const m = MISSIONS[s.mission.index]; const g = m?.goals.find((x) => !x.done(s));
  const reply = () => {
    if (!t.trim()) return;
    d({ t: 'agentSay', msg: { from: 'user', text: t } }); setT('');
    setTimeout(() => d({ t: 'agentSay', msg: g ? { from: 'agent', text: `For changes to your org's setup, use Setup with Agentforce on Setup Home. Your next mission step: ${g.text}.`, to: g.where(s), cta: 'Take me there' } : { from: 'agent', text: 'You\'ve finished every mission. Nice work!' } }), 700);
  };
  return (<div className="mm-afpanel" role="dialog" aria-label="Agentforce">
    <div className="hd"><Icon n="einstein" cls="lg" />Agentforce <small>sandbox guide</small><button style={{ marginLeft: 'auto', border: 0, background: 'none', cursor: 'pointer' }} onClick={() => d({ t: 'agent', open: false })} aria-label="Close"><Icon n="close" /></button></div>
    <div className="bd"><div className="mm-afmsg">Hi Eric! I'm your guide in this sandbox. Explore anything in the Private Wealth app. When you're ready, I can take you to your next mission step.</div>
      {g && <div className="mm-afmsg"><b>Next step:</b> {g.text}<div style={{ marginTop: 6 }}><button className="mm-btn brand" onClick={(e) => { d({ t: 'nudge', followed: true }); d({ t: 'agent', open: false }); takeMeThere(e, 'dock'); }}>Take me there</button></div></div>}
      {s.agentMsgs.map((x, i) => (<div key={i} className={`mm-afmsg ${x.from === 'user' ? 'me' : ''}`}>{x.text}
        {x.to && <div style={{ marginTop: 6 }}><button className="mm-btn brand" onClick={(e) => { d({ t: 'nudge', followed: true }); d({ t: 'agent', open: false }); takeMeThere(e, 'agent'); }}>{x.cta || 'Take me there'}</button></div>}</div>))}</div>
    <div style={{ padding: 10, borderTop: '1px solid #eee' }}><textarea style={{ width: '100%', border: '1px solid #c9c9c9', borderRadius: 6, padding: 8, font: 'inherit', fontSize: 13 }} rows={2} placeholder="Ask the guide..." value={t}
      onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); reply(); } }} /><div style={{ fontSize: 11, color: '#706e6b' }}>The guide helps you navigate. Org changes happen in Setup with Agentforce.</div></div></div>);
}

/* ---------------- boundary modal ---------------- */
export function Boundary() {
  const { s, act } = useStore();
  if (!s.boundary) return null;
  const m = MISSIONS[s.mission.index]; const g = m?.goals.find((x) => !x.done(s));
  return (<div className="mm-scrim" onClick={() => act.boundary(null)}><div className="mm-modal" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-label="Not open in the sandbox">
    <div className="hd"><Icon n="lock" cls="lg" /> This area isn't open in the sandbox</div>
    <div className="bd"><b>{s.boundary}</b> is part of real Salesforce, but it's outside this sandbox. Here you can explore the Private Wealth app freely; deeper settings stay locked so you can't break anything.</div>
    <div className="ft"><button className="mm-btn" onClick={() => act.boundary(null)}>Keep exploring</button>
      {g && <button className="mm-btn brand" onClick={() => { act.boundary(null); track('nudge_followed', { what: 'boundary' }); go(g.where(s)); }}>Back to mission</button>}</div></div></div>);
}

/* ---------------- intro & finale ---------------- */
export function Intro() {
  const { s, d } = useStore();
  if (s.started) return null;
  return (<div className="mm-hero"><div className="in">
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}><img src={`${BASE}hb_wordmark.png`} alt="Husch Blackwell" style={{ height: 22 }} /><span style={{ opacity: .8 }}>×</span><img src={`${BASE}sf_logo.png`} alt="Salesforce" style={{ height: 40 }} /></div>
    <div className="k">MISSION MODE · DAY 2 ON SALESFORCE</div>
    <h1>Run a real change request yourself.</h1>
    <p>A partner needs three changes by Friday. You're the admin. Explore the Private Wealth app as much as you like. When you're ready, complete the missions, mostly by asking Agentforce.</p>
    <div className="row">{MISSIONS.map((m, i) => <div key={m.id}><b>Mission {i + 1}</b>{m.title}</div>)}</div>
    <button className="go" onClick={() => { d({ t: 'start' }); go('/o/Account/list?view=PW_Client_Entities'); }}>Start Mission 1 →</button>
    <div className="fine">Interactive replica of a Salesforce demo org, built from real screens and real metadata. All data is fictional. Agentforce replies are replays of a real recorded session; nothing you do changes a real org. Anonymous usage is recorded to improve this demo. Best on a desktop browser.</div>
  </div></div>);
}

export function Finale() {
  const { s } = useStore();
  if (!s.finished) return null;
  const total = Object.values(s.mission.times).reduce((a, b) => a + b, 0);
  return (<div className="mm-hero"><div className="in">
    <div className="k">ALL MISSIONS COMPLETE</div><h1>That's Day 2 on Salesforce.</h1>
    <p>You handled Dana's change request and Jordan's follow-up, mostly by just asking, with every change logged.</p>
    <div className="mm-score"><div><b>{mmss(total)}</b><span>your total time</span></div><div><b>{MISSIONS.length}/{MISSIONS.length}</b><span>missions</span></div>
      <div><b>{s.visited.length}</b><span>pages explored</span></div><div><b>{s.nudges.shown}</b><span>nudges along the way</span></div></div>
    <table className="mm-cmp"><thead><tr><th>Mission</th><th>You</th><th>Our recorded build</th></tr></thead><tbody>
      {MISSIONS.map((m, i) => <tr key={m.id}><td>{m.title}</td><td>{mmss(s.mission.times[i] ?? 0)}</td><td>{mmss(m.realSeconds)}</td></tr>)}</tbody></table>
    <p style={{ marginTop: 20 }}><b>Bring us one of your own change requests.</b> We'll build it live with your team, in your org.</p>
    <div style={{ display: 'flex', gap: 12 }}><button className="go" onClick={() => { sessionStorage.removeItem('mm_state'); location.hash = ''; location.reload(); }}>Play again</button>
      <button className="go" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,.3)' }} onClick={() => go('/welcome')}>Back to overview</button></div>
    <div className="fine">Recorded build times come from one continuous on-screen take in the demo org (main build 16:07, follow-up 2:38).</div>
  </div></div>);
}
