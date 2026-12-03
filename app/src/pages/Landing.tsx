import { useEffect, useRef, useState, type JSX } from 'react';
import '../landing.css';
import { useStore } from '../state/store';
import { go } from '../lib/router';
import { track } from '../lib/telemetry';

const B = import.meta.env.BASE_URL;
const L = (n: string) => `${B}landing/${n}.webp`;
const ICONS: Record<string, JSX.Element> = {
  compass: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#9fd0ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="#9fd0ff" fillOpacity=".25" /></svg>,
  target: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#e8a33d" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="#e8a33d" /></svg>,
  spark: <svg viewBox="0 0 24 24" width="24" height="24" fill="#7fd6b9"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z" /><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" opacity=".7" /></svg>,
};
const WHY_ICONS: Record<string, JSX.Element> = {
  clock: <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#e8a33d" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg>,
  layers: <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#9fd0ff" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" opacity=".75" /><path d="M3 17.5l9 5 9-5" opacity=".45" /></svg>,
  hand: <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#7fd6b9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 11V5.5a1.5 1.5 0 013 0V10" /><path d="M11 9.5V4a1.5 1.5 0 013 0v6" /><path d="M14 9.5V5.5a1.5 1.5 0 013 0V13" /><path d="M8 11a1.5 1.5 0 00-3 0v2.5c0 4 3 7.5 7 7.5s6-3 6-6.5V11" /></svg>,
};
const SCREENS = ['02-world-list', '04-agent-plan', '06-agent-perms', '08-record-with-conflicts'];

function useReveal(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: el, threshold: 0.12 });
    el.querySelectorAll('.lp-rv').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
}

export function Landing() {
  const { s, d } = useStore();
  const root = useRef<HTMLDivElement>(null); const frame = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState(0); const [leaving, setLeaving] = useState(false);
  const [portal, setPortal] = useState<{ r: DOMRect; full: boolean } | null>(null);
  useReveal(root);
  useEffect(() => { const h = setInterval(() => setShot((x) => (x + 1) % SCREENS.length), 3200); return () => clearInterval(h); }, []);
  useEffect(() => { track('page_view', { page: '/welcome' }); }, []);
  const resumed = s.started && !s.finished;

  const enter = () => {
    if (leaving) return;
    track('session_start', { what: resumed ? 'resume' : 'enter' });
    const r = frame.current?.getBoundingClientRect();
    const target = resumed ? (sessionStorage.getItem('mm_last') || '/o/Account/list?view=PW_Client_Entities') : '/o/Account/list?view=PW_Client_Entities';
    if (!r || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { if (!s.started) d({ t: 'start' }); go(target); return; }
    setLeaving(true); setPortal({ r, full: false });
    requestAnimationFrame(() => requestAnimationFrame(() => setPortal({ r, full: true })));
    setTimeout(() => { if (!s.started) d({ t: 'start' }); go(target); }, 1050);
  };
  const scrollTo = (id: string) => root.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (<>
    <div ref={root} className={`lp ${leaving ? 'leaving' : ''}`} role="main" aria-label="Mission Mode overview">
      <nav className="lp-nav"><div className="lp-wrap">
        <div className="lp-lock"><img className="hb" src={`${B}hb_wordmark.png`} alt="Husch Blackwell" /><span className="x">×</span><img className="sf" src={`${B}sf_logo.png`} alt="Salesforce" /></div>
        <div className="links"><a onClick={() => scrollTo('why')}>Why it exists</a><a onClick={() => scrollTo('what')}>What it is</a><a onClick={() => scrollTo('how')}>How it works</a><a onClick={() => scrollTo('missions')}>Missions</a><a onClick={() => scrollTo('real')}>What's real</a></div>
        <button className="lp-cta" onClick={enter}>{resumed ? 'Resume' : 'Enter the sandbox'} <span className="arr">→</span></button>
      </div></nav>

      {/* hero */}
      <header className="lp-hero"><div className="lp-grid-bg" /><div className="lp-wrap">
        <div className="lp-rv in">
          <span className="lp-eyebrow"><span className="dot" />Mission Mode · Day 2 on Salesforce</span>
          <h1>Run a real Salesforce change request. <em>Yourself.</em></h1>
          <p className="lead">A partner needs three changes before Friday's practice meeting. You're the admin. Step inside a working replica of a Salesforce org, explore it freely, and complete the request, mostly by asking Agentforce in plain English.</p>
          <div className="row"><button className="lp-cta big" onClick={enter}>{resumed ? 'Resume your missions' : 'Enter the sandbox'} <span className="arr">→</span></button>
            <button className="lp-ghost" onClick={() => scrollTo('how')}>See how it works</button></div>
          <div className="lp-trust"><span><i>✓</i> About 10 minutes</span><span><i>✓</i> No login, nothing to install</span><span><i>✓</i> Can't break anything</span></div>
        </div>
        <div className="lp-stagev lp-rv in">
          <div ref={frame} className="lp-browser"><div className="chrome"><i /><i /><i /><div className="url">privatewealth.lightning.force.com · interactive replica</div></div>
            <div className="screens">{SCREENS.map((n, i) => <img key={n} className={i === shot ? 'on' : ''} src={L(n)} alt="" />)}</div></div>
          <div className="lp-float toast"><b>New message from Dana Whitfield</b>Two Harrington Holdings LLCs came in this week. Can we track conflict review?</div>
          <div className="lp-float agent"><div className="t">✦ Agentforce</div><div className="bub">Here's my plan. Nothing changes until you approve it.</div><button>Execute the plan</button></div>
          <div className="lp-float card"><div className="h">MISSION 1 / 4<span>2:14</span></div><div className="b">
            <div className="g ok">✓ Open Setup</div><div className="g ok">✓ Ask Agentforce for the fields</div><div className="g cur">▸ Set attorney and staff access</div><div className="g">○ Put the fields on the page</div></div></div>
        </div>
      </div></header>

      {/* why this exists */}
      <section id="why" className="lp-sec lp-why"><div className="lp-wrap">
        <div className="lp-why-top lp-rv">
          <div><div className="lp-kicker">Why this exists</div>
            <h2>You already know Salesforce <em>can</em> do it. The real question is living with it.</h2></div>
          <p className="sub">The capability question gets answered quickly. What stays with you is Day 2: who maintains it, how complex it gets over time, and whether a lean applications team can change it without a ticket queue and a consultant on call. This sandbox exists so you can answer that for yourself, hands-on, instead of taking our word for it.</p>
        </div>
        <div className="lp-worries">
          {[['clock', 'Long-term maintenance', 'Every new request becomes a ticket, a consultant and a backlog. Small changes take weeks.',
             'A partner\'s three-part request handled by one admin, start to finish. A week later, a permission fix in one sentence.'],
            ['layers', 'Complexity that builds up', 'Changes ripple across dozens of Setup screens, and nobody can say who changed what, or why.',
             'Agentforce shows you its plan before it builds anything, and every change lands in the audit trail, including which ones the agent made.'],
            ['hand', 'Hard for non-specialists', 'Only a certified expert can safely touch it, so the people closest to the work wait.',
             'You type requests in plain English, approve the drafts and click through the rest. No code, no syntax, and you can\'t break anything.']].map(([ic, h, worry, see], i) => (
            <div key={h} className="lp-worry lp-rv" style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="w-ic">{WHY_ICONS[ic]}</div><h3>{h}</h3>
              <div className="w-row worry"><span className="lab">The worry</span><p>{worry}</p></div>
              <div className="w-arrow" aria-hidden>↓</div>
              <div className="w-row see"><span className="lab">What you'll try here</span><p>{see}</p></div>
            </div>))}
        </div>
        <div className="lp-why-band lp-rv">
          <div className="lp-why-flow"><span className="old">Ticket</span><span className="sep">→</span><span className="old">Consultant</span><span className="sep">→</span><span className="old">Weeks</span></div>
          <div className="lp-why-vs">becomes</div>
          <div className="lp-why-flow"><span className="new">Ask</span><span className="sep">→</span><span className="new">Approve</span><span className="sep">→</span><span className="new">Done, and logged</span></div>
          <p>The goal is simple: leave with a real feel for how easy it is to modify, extend and maintain Salesforce, on Day 2, Day 200 and beyond. <b>Run lean. Change fast.</b></p>
        </div>
      </div></section>

      {/* what it is */}
      <section id="what" className="lp-sec alt"><div className="lp-wrap">
        <div className="lp-rv"><div className="lp-kicker">What this is</div><h2>A guided mission inside a real-feeling Salesforce.</h2>
          <p className="sub">Not a slideshow, and not a video. This is a hands-on replica of a Salesforce org built for a private wealth practice, with real screens, real setup and fictional client data. You click, type and decide, just like you would on Day 2.</p></div>
        <div className="lp-pillars">
          {[['compass', 'rgba(1,118,211,.22)', 'An open world to explore', 'Accounts, contacts, engagements, leads, reports and dashboards, all clickable. Wander as much as you like; nothing you do touches a real org.'],
            ['target', 'rgba(232,163,61,.2)', 'Missions with a real brief', 'A partner\'s actual-style change request becomes four missions. A mission card tracks your goals and your time.'],
            ['spark', 'rgba(127,214,185,.18)', 'Agentforce does the heavy lifting', 'Type what you need in your own words. Agentforce drafts a plan, you approve it, and it builds. It also tells you honestly what it can\'t do yet.']].map(([ic, bg, h, p], i) => (
            <div key={h} className="lp-pill lp-rv" style={{ transitionDelay: `${i * 90}ms` }}><div className="ic" style={{ background: bg }}>{ICONS[ic]}</div><h3>{h}</h3><p>{p}</p></div>))}
        </div>
      </div></section>

      {/* the brief */}
      <section className="lp-sec"><div className="lp-wrap">
        <div className="lp-rv"><div className="lp-kicker">The request</div><h2>It starts with an email like this.</h2></div>
        <div className="lp-brief">
          <div className="lp-mail lp-rv"><div className="hd"><div className="av">DW</div><div className="who"><b>Dana Whitfield</b><span>Partner, Private Wealth Group · to you</span></div></div>
            <div className="bd">Two different <mark>Harrington Holdings LLCs</mark> came in this week, and we nearly mixed them up. Can we <mark>track conflict review status</mark> on each client entity? Also, add a <mark>"Referral Received" stage</mark> ahead of the engagement letter. And I need a <mark>report of conflict status by relationship owner</mark> before Friday's practice meeting.</div></div>
          <div className="lp-asks">
            {[['1', 'Conflict review on every client entity', 'Two new fields. Attorneys can edit, staff can only read.'], ['2', 'A new "Referral Received" stage', 'Right before the engagement letter, in the engagement process.'],
              ['3', 'Dana\'s report by Friday', 'Conflict status by relationship owner, so same-name entities stay clearly separate.'], ['+', 'And a week later…', 'A paralegal can\'t edit a field. You fix it with one question and one sentence.']].map(([k, b, t], i) => (
              <div key={b} className="lp-ask lp-rv" style={{ transitionDelay: `${i * 80}ms` }}><div className="k">{k}</div><div><b>{b}</b><span>{t}</span></div></div>))}
          </div>
        </div>
      </div></section>

      {/* how it works */}
      <section id="how" className="lp-sec alt"><div className="lp-wrap">
        <div className="lp-rv" style={{ textAlign: 'center' }}><div className="lp-kicker">How it works</div><h2>Explore freely. The mission keeps you on track.</h2>
          <p className="sub" style={{ margin: '0 auto' }}>Like an open-world game: go wherever you want, and when you wander, the sandbox gently pulls you back with notifications that look like they belong in Salesforce.</p></div>
        <div className="lp-steps">
          {[['1', 'Read the brief', 'Dana\'s message arrives in your notifications. The mission card shows your first goal.'], ['2', 'Explore anything', 'Open records, sort lists, peek at reports. Locked areas just show a friendly boundary.'],
            ['3', 'Get nudged back', 'A bell message, then a toast, then Agentforce offers to take you there, cursor and all.'], ['4', 'See your time', 'Finish all four missions and compare your time with our real recorded build.']].map(([n, h, p], i) => (
            <div key={h} className="lp-step lp-rv" style={{ transitionDelay: `${i * 100}ms` }}><div className="n">{n}</div><h3>{h}</h3><p>{p}</p></div>))}
        </div>
      </div></section>

      {/* missions */}
      <section id="missions" className="lp-sec"><div className="lp-wrap">
        <div className="lp-rv"><div className="lp-kicker">Your four missions</div><h2>Three asks from a partner. One follow-up a week later.</h2></div>
        <div className="lp-missions">
          {[['MISSION 1', 'ai', 'By prompt', '04-agent-plan', 'Track conflict review', 'Ask Agentforce for two fields and the right access in one plain-English request. Review its plan, approve it, then place the fields on the client page.', '~4 min'],
            ['MISSION 2', 'hand', 'Point and click', 'stage', 'Add a "Referral Received" stage', 'Ask Agentforce first: it tells you honestly it can\'t add stage values yet. So you do it in Setup, no code, in a couple of minutes.', '~2 min'],
            ['MISSION 3', 'mix', 'Edit + report', 'report', 'Clear the right Harrington', 'Same name, different family, different owner. Clear one, put the other in review, then build Dana\'s report from your own edits.', '~3 min'],
            ['MISSION 4', 'ai', 'By prompt', '06-agent-perms', 'A week later: "I can\'t edit this field"', 'Ask Agentforce why a paralegal is blocked. It checks the permissions and explains. One sentence and one approval later, it\'s fixed.', '~1 min']].map(([tag, cls, how, img, h, p, t], i) => (
            <div key={h} className="lp-m lp-rv" style={{ transitionDelay: `${(i % 2) * 90}ms` }}><div className="img"><img src={L(img)} alt="" loading="lazy" /><span className="tag">{tag}</span><span className={`how ${cls}`}>{how}</span></div>
              <div className="bd"><h3>{h}</h3><p>{p}</p><div className="meta"><span>⏱ {t}</span><span>Real screens from the demo org</span></div></div></div>))}
        </div>
      </div></section>

      {/* feature: agentforce */}
      <section className="lp-sec alt"><div className="lp-wrap">
        <div className="lp-feat lp-rv"><div className="tx"><div className="lp-kicker">The Day 2 moment</div><h2>Describe it. Review it. Approve it.</h2>
          <p className="sub">The part IT leaders care about most: Agentforce proposes, you decide. Nothing is created until you approve, and every change lands in the audit trail, including which ones the agent made.</p>
          <ul><li><i>✓</i>Type in your own words. No syntax, no setup menus to memorise.</li><li><i>✓</i>See the exact fields and permissions before they're created.</li><li><i>✓</i>Every change logged: who, when, and whether the agent did it.</li></ul></div>
          <div className="shot"><img src={L('06-agent-perms')} alt="Agentforce draft permission changes awaiting approval" loading="lazy" /></div></div>
        <div className="lp-feat rev lp-rv"><div className="tx"><div className="lp-kicker">Room to roam</div><h2>Go off the path. You can't break it.</h2>
          <p className="sub">Wander into leads, open an engagement, poke around Setup. Deep settings stay locked behind a friendly boundary, and the mission is always one click away.</p>
          <ul><li><i>✓</i>A real Lightning experience, rebuilt from the org's own setup.</li><li><i>✓</i>Gentle nudges, never pop-up walls.</li><li><i>✓</i>"Take me there" shows you exactly where to click next.</li></ul></div>
          <div className="shot"><img src={L('09-boundary')} alt="Sandbox boundary message" loading="lazy" /></div></div>
      </div></section>

      {/* stats */}
      <section className="lp-sec"><div className="lp-wrap">
        <div className="lp-rv"><div className="lp-kicker">Measured, not claimed</div><h2>We built this exact request on camera first.</h2>
          <p className="sub">One admin, one continuous take, the clock running the whole time. The sandbox lets you try the same thing and compare.</p></div>
        <div className="lp-stats">{[['16:07', 'on the clock for all three asks'], ['2:38', 'for the follow-up fix, by prompt'], ['0', 'lines of code'], ['4', 'missions, about 10 minutes']].map(([b, sp], i) => (
          <div key={b + sp} className="lp-stat lp-rv" style={{ transitionDelay: `${i * 80}ms` }}><b>{b}</b><span>{sp}</span></div>))}</div>
      </div></section>

      {/* what's real */}
      <section id="real" className="lp-sec alt"><div className="lp-wrap">
        <div className="lp-rv"><div className="lp-kicker">What's real here</div><h2>Honest by design.</h2></div>
        <div className="lp-real">
          <div className="r lp-rv"><h3>Real</h3><p>The look and layout of every screen, the org's setup and page designs, and the builder screens, which are actual captures from a Salesforce demo org.</p></div>
          <div className="p lp-rv"><h3>Replayed</h3><p>Agentforce's replies come from a real recorded session, matched to what you type. That includes the honest "I can't do that yet" answers.</p></div>
          <div className="s lp-rv"><h3>Fictional</h3><p>Every client, partner and record is made up. Your changes live only in this browser tab, and nothing touches a real org.</p></div>
        </div>
        <div className="lp-final lp-rv"><div className="lp-kicker">Ready?</div><h2>Dana's waiting on Friday's report.</h2><p>Step into the sandbox. Explore first if you like; the missions will wait for you.</p>
          <button className="lp-cta big" onClick={enter}>{resumed ? 'Resume your missions' : 'Enter the sandbox'} <span className="arr">→</span></button></div>
      </div></section>

      <footer className="lp-foot"><div className="lp-wrap"><div className="lp-lock"><img className="hb" src={`${B}hb_wordmark.png`} alt="Husch Blackwell" /><span className="x">×</span><img className="sf" src={`${B}sf_logo.png`} alt="Salesforce" /></div>
        <div>Interactive replica of a Salesforce demo org, built from real screens and real metadata. All names and data are fictional. Agentforce replies are replays of a real recorded session. Anonymous usage (never what you type) is recorded to improve this demo. Best on a desktop browser.</div></div></footer>
    </div>
    {portal && (<div className="lp-portal" style={portal.full ? { left: 0, top: 0, width: '100vw', height: '100vh', borderRadius: 0 } : { left: portal.r.left, top: portal.r.top, width: portal.r.width, height: portal.r.height }}>
      <img src={L(SCREENS[0])} alt="" /></div>)}
    {portal && <div className="lp-enter-msg"><div>Entering the sandbox…</div></div>}
  </>);
}
