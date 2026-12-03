import { useEffect, useRef, useState } from 'react';
import cuts from '../data/cutscenes.json';
import { useStore } from '../state/store';
import { go } from '../lib/router';
import { track } from '../lib/telemetry';
import { Icon } from '../ui/Icon';
import { DE_HH } from '../state/store';

const BASE = import.meta.env.BASE_URL;
type Step = { img: string; kind: 'click' | 'type' | 'drag' | 'scroll'; label: string; hint: string; hot: { x: number; y: number }; target?: { x: number; y: number }; text?: string; box?: { w: number; h: number } };
const HW = 60, HH = 20; // default visible hotspot half-size (source px); clicks accepted with a small margin
const halfW = (st: Step) => (st.box ? st.box.w / 2 : HW); const halfH = (st: Step) => (st.box ? st.box.h / 2 : HH);

export function Cutscene({ id }: { id: string }) {
  const c = (cuts as any)[id] as { title: string; width: number; height: number; steps: Step[]; end: string };
  const { s, act } = useStore();
  const [i, setI] = useState(0); const [done, setDone] = useState(false); const [scale, setScale] = useState(1);
  const [typer, setTyper] = useState(false); const [typed, setTyped] = useState(''); const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [armed, setArmed] = useState(false); const [pulse, setPulse] = useState(false); const [rip, setRip] = useState<{ x: number; y: number; ok: boolean; k: number } | null>(null);
  const lastAct = useRef(Date.now()); const lastHint = useRef(0); const box = useRef<HTMLDivElement>(null);
  const st = c?.steps[i];

  useEffect(() => {
    const f = () => { const panel = c.width < 1900 ? 380 : 0; setScale(Math.min((window.innerWidth - panel) / c.width, (window.innerHeight) / c.height)); };
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, [id]);
  useEffect(() => { // preload upcoming frames
    c.steps.slice(i + 1, i + 4).forEach((x) => { const im = new Image(); im.src = BASE + x.img; });
    setPulse(false); setTyper(false); setTyped(''); setArmed(false); lastAct.current = Date.now();
  }, [i]);
  useEffect(() => { const h = setInterval(() => { if (Date.now() - lastAct.current > 12000) setPulse(true); }, 1000); return () => clearInterval(h); }, []);
  useEffect(() => { const f = () => setPulse(true); window.addEventListener('mm-cut-hint', f); return () => window.removeEventListener('mm-cut-hint', f); }, []);
  if (!c) return null;

  const finish = () => {
    setDone(true);
    setTimeout(() => {
      if (id === 'appbuilder') { act.flag('pageHasConflicts', [{ action: 'Changed Lightning Page: Private Wealth Account', section: 'Lightning Pages' }]); act.toast({ kind: 'success', title: 'Page saved', body: 'The Conflicts section now shows on client entity pages only.' }); go(`/r/Account/${DE_HH(s)?.Id}`); }
      if (id === 'stage') { act.flag('stageAdded', [{ action: 'Updated business process "Engagement Process" picklist values: added Referral Received', section: '' }, { action: 'Reordered Stage picklist', section: 'Customize Opportunities' }, { action: 'Added value Referral Received to Stage picklist', section: 'Customize Opportunities' }]); act.toast({ kind: 'success', title: 'Referral Received added', body: 'It sits before Engagement Letter Sent in the Engagement Process.' }); go('/o/Opportunity/list'); }
      if (id === 'report') { act.flag('reportSaved'); act.toast({ kind: 'success', title: 'Report saved', body: 'Conflict Review by Relationship Owner (Private Wealth folder).' }); go('/report/conflict'); }
    }, 1500);
  };
  const advance = (assist = false) => {
    if (assist) track('step_assist', { what: `${id}:${i}` });
    if (i + 1 >= c.steps.length) finish(); else setTimeout(() => setI(i + 1), 280);
  };
  const toSrc = (e: React.MouseEvent | React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
  const near = (p: { x: number; y: number }, h: { x: number; y: number }, wx = HW, wy = HH) => Math.abs(p.x - h.x) < wx && Math.abs(p.y - h.y) < wy;
  const miss = (p: { x: number; y: number }) => {
    setRip({ ...p, ok: false, k: Date.now() }); track('wrong_click', { what: `${id}:${i}` });
    if (Date.now() - lastHint.current > 3500) { lastHint.current = Date.now(); act.toast({ kind: 'info', title: 'Not quite', body: `${st.hint}. (Click Hint to highlight it.)` }); }
  };
  const hit = (p: { x: number; y: number }) => { setRip({ ...p, ok: true, k: Date.now() }); };

  const onDown = (e: React.PointerEvent) => {
    if (done || typer) return; lastAct.current = Date.now(); const p = toSrc(e);
    if (st.kind === 'drag' && near(p, st.hot, HW, 22)) { (e.target as Element).setPointerCapture?.(e.pointerId); setGhost(p); }
  };
  const onMove = (e: React.PointerEvent) => { if (ghost) setGhost(toSrc(e)); };
  const onUp = (e: React.PointerEvent) => {
    if (done || typer) return; const p = toSrc(e);
    if (st.kind === 'drag') {
      if (ghost) { setGhost(null); if (st.target && near(p, st.target, 140, 60)) { hit(p); return advance(); } if (!near(p, st.hot, HW, 22)) return miss(p); setArmed(true); return; }
      if (armed && st.target && near(p, st.target, 140, 60)) { hit(p); return advance(); }
      if (near(p, st.hot, HW, 22)) { setArmed(true); return act.toast({ kind: 'info', title: 'Now drag it', body: 'Drag to the highlighted spot, or click where it should go.' }); }
      return miss(p);
    }
    if (st.kind === 'scroll') { hit(p); return advance(); }
    if (near(p, st.hot, halfW(st) + 16, halfH(st) + 10)) { hit(p); if (st.kind === 'type') return setTyper(true); return advance(); }
    miss(p);
  };
  const acceptType = () => {
    const want = (st.text || '').toLowerCase(); const got = typed.trim().toLowerCase();
    if (!want || got === want || (got.length >= 3 && want.startsWith(got)) || (got.length >= 4 && got.includes(want.slice(0, 4)))) { setTyper(false); advance(); }
    else act.toast({ kind: 'info', title: `Type "${st.text}"`, body: 'Or click "Use suggested".' });
  };
  const img = done ? c.end : st.img;
  const S = (v: number) => v * scale;
  return (<div className="mm-cut" onWheel={() => { if (st?.kind === 'scroll' && !done) { lastAct.current = Date.now(); advance(); } }}>
    <div ref={box} className="stage" style={{ width: S(c.width), height: S(c.height) }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}>
      <img src={BASE + img} alt={`${c.title}: ${done ? 'saved' : st.hint}`} />
      {!done && st.kind !== 'scroll' && <div className={`mm-hot ${pulse ? 'pulse' : ''}`} style={{ left: S(st.hot.x - halfW(st)), top: S(st.hot.y - halfH(st)), width: S(halfW(st) * 2), height: S(halfH(st) * 2) }} />}
      {!done && st.kind === 'scroll' && pulse && <div className="mm-scrollhint">Scroll down ↓</div>}
      {!done && st.kind === 'drag' && st.target && (armed || pulse || ghost) && <div className="mm-hot pulse" style={{ left: S(st.target.x - 90), top: S(st.target.y - 30), width: S(180), height: S(60) }} />}
      {ghost && <div className="mm-ghost" style={{ left: S(ghost.x) + 8, top: S(ghost.y) + 8 }}>{st.label.replace('drag ', '')}</div>}
      {rip && <div key={rip.k} className={`mm-ripple ${rip.ok ? 'ok' : ''}`} style={{ left: S(rip.x), top: S(rip.y) }} />}
      {typer && (<div className="mm-typer" style={{ left: Math.min(S(st.hot.x) - 20, S(c.width) - 320), top: S(st.hot.y) + 18 }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        <input autoFocus value={typed} placeholder={`Type: ${st.text}`} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') acceptType(); }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}><small>Press Enter</small><span className="mm-link" style={{ fontSize: 12 }} onClick={() => { setTyped(st.text || ''); setTimeout(() => { setTyper(false); advance(); }, 250); }}>Use suggested</span></div></div>)}
      <div className="bar" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        <b>{c.title}</b><span style={{ opacity: .8 }}>real screens from the demo org</span><span>Step {Math.min(i + 1, c.steps.length)} of {c.steps.length}</span>
        {!done && <><button onClick={() => { setPulse(true); act.toast({ kind: 'info', title: st.hint }); }}>Hint</button><button onClick={() => { setPulse(false); advance(true); }}>Do this step for me</button></>}
        <button onClick={() => history.back()} title="Leave without saving">Exit</button></div>
      {done && <div style={{ position: 'absolute', left: '50%', top: '45%', transform: 'translate(-50%,-50%)', background: '#2e844a', color: '#fff', padding: '14px 26px', borderRadius: 10, fontSize: 18, boxShadow: '0 8px 30px rgba(0,0,0,.4)' }}><Icon n="check" /> Saved</div>}
    </div>
    {c.width < 1900 && (<div style={{ flex: 1, background: '#fff', borderLeft: '1px solid #ddd', padding: 16, fontSize: 13.5, color: '#181818' }}>
      <div style={{ color: '#0176d3', fontSize: 18, display: 'flex', gap: 8, alignItems: 'center' }}><Icon n="einstein" cls="lg" />Agentforce <small style={{ fontSize: 11, color: '#8c4b02', background: '#fef1d6', borderRadius: 4, padding: '1px 6px' }}>sandbox guide</small></div>
      <div className="mm-afmsg" style={{ marginTop: 14 }}>Agentforce can't build reports for you yet. We checked. Report Builder is point-and-click, no code.</div>
      <div className="mm-afmsg"><b>Now:</b> {done ? 'Saved!' : st.hint}</div></div>)}
  </div>);
}
