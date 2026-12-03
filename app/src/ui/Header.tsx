import { useState, useRef, useEffect } from 'react';
import { Icon } from './Icon';
import { useStore, listFor, OBJ_LABEL, type Obj } from '../state/store';
import { go, type Route } from '../lib/router';

const BASE = import.meta.env.BASE_URL;

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    setTimeout(() => document.addEventListener('mousedown', f)); return () => document.removeEventListener('mousedown', f);
  }, [open]);
  return ref;
}

export function HonestyBar() {
  return (<div className="mm-honest" role="note"><span className="lock"><img src={`${BASE}hb_wordmark.png`} alt="Husch Blackwell" /><span>×</span><img src={`${BASE}sf_logo.png`} alt="Salesforce" /></span>
    <span><b>Interactive replica</b> of a Salesforce org · fictional data · Agentforce replies are replays of a real recorded session</span>
    <button className="ovr" data-guide="overview" onClick={() => go('/welcome')} title="Back to the Mission Mode overview">← Mission Mode overview</button></div>);
}

export function GlobalHeader({ route }: { route: Route }) {
  const { s, d, act } = useStore();
  const [q, setQ] = useState(''); const [gear, setGear] = useState(false); const [bell, setBell] = useState(false); const [me, setMe] = useState(false);
  const gRef = useOutside(gear, () => setGear(false)); const bRef = useOutside(bell, () => setBell(false)); const mRef = useOutside(me, () => setMe(false));
  const unread = s.notes.filter((n) => !n.read).length;
  const hits = q.length > 1 ? (['Account', 'Contact', 'Opportunity', 'Lead'] as Obj[]).flatMap((o) =>
    listFor(s, o).filter((r) => String(r.Name).toLowerCase().includes(q.toLowerCase())).map((r) => ({ o, r }))).slice(0, 8) : [];
  const onRecord = route.parts[0] === 'r' && route.parts[1] === 'Account';
  return (
    <div className="mm-gh">
      <img className="logo" src={`${BASE}sf_logo.png`} alt="Salesforce" onClick={() => go('/o/Account/list')} />
      <div className="search">
        <Icon n="search" />
        <input placeholder={route.parts[0] === 'setup' ? 'Search Setup' : 'Search...'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        {hits.length > 0 && (<div className="mm-dd" style={{ left: 0, right: 0, top: 36 }}>
          {hits.map(({ o, r }) => (<div key={r.Id} className="it" onClick={() => { setQ(''); go(`/r/${o}/${r.Id}`); }}>
            <b>{r.Name}</b><span style={{ color: '#706e6b' }}>{OBJ_LABEL[o][0]}{o === 'Account' && r.State_of_Formation__c ? ` · ${r.State_of_Formation__c}` : ''}</span></div>))}
        </div>)}
      </div>
      <div className="tools">
        <button className="tool af" title="Agentforce" onClick={() => d({ t: 'agent', open: !s.agentOpen })}><Icon n="einstein" cls="lg" /></button>
        <button className="tool" title="Favorites" onClick={() => act.toast({ kind: 'info', title: 'Favorites aren\'t part of this sandbox.' })}><Icon n="favorite" /></button>
        <button className="tool" title="Global Actions" onClick={() => act.boundary('Global actions (create new records)')}><Icon n="add" /></button>
        <button className="tool" title="Help" onClick={() => act.toast({ kind: 'info', title: 'Need a hand?', body: 'Open the mission card (bottom left) and click Hint.' })}><Icon n="question" /></button>
        <div ref={gRef} style={{ position: 'relative' }}>
          <button className="tool" title="Setup" data-guide="gear" aria-haspopup onClick={() => setGear(!gear)}><Icon n="settings" /></button>
          {gear && (<div className="mm-dd" style={{ right: 0, top: 38 }}>
            <div className="it" data-guide="gear-setup" onClick={() => { setGear(false); go('/setup/home'); }}><Icon n="settings" />Setup<span style={{ marginLeft: 'auto', color: '#706e6b', fontSize: 11 }}>for current app</span></div>
            <div className={`it ${onRecord ? '' : 'dis'}`} data-guide="gear-editpage" onClick={() => {
              setGear(false);
              if (!onRecord) return act.toast({ kind: 'info', title: 'Edit Page works on a record page.', body: 'Open a client entity first.' });
              if (!s.flags.fieldsCreated) return act.toast({ kind: 'warning', title: 'Nothing new to add yet', body: 'Create the conflict fields with Agentforce first.' });
              go('/cut/appbuilder');
            }}><Icon n="edit" />Edit Page</div>
            <div className="sep" />
            <div className="it dis" onClick={() => { setGear(false); act.boundary('Service Setup'); }}><Icon n="lock" />Service Setup</div>
            <div className="it dis" onClick={() => { setGear(false); act.boundary('Developer Console'); }}><Icon n="lock" />Developer Console</div>
            <div className="it dis" onClick={() => { setGear(false); act.boundary('Edit Object'); }}><Icon n="lock" />Edit Object</div>
          </div>)}
        </div>
        <div ref={bRef} style={{ position: 'relative' }}>
          <button className="tool" title="Notifications" onClick={() => { setBell(!bell); d({ t: 'readNotes' }); }}><Icon n="notification" />{unread > 0 && <span className="badge">{unread}</span>}</button>
          {bell && (<div className="mm-dd mm-notes"><div style={{ padding: '6px 14px 8px', fontWeight: 700 }}>Notifications</div>
            {s.notes.length === 0 && <div className="mm-note">No notifications yet.</div>}
            {s.notes.map((n) => (<div key={n.id} className={`mm-note ${n.read ? '' : 'unread'}`} onClick={() => { setBell(false); if (n.to) go(n.to); }}>
              <b>{n.from}</b><div>{n.title}</div><div style={{ color: '#706e6b', fontSize: 12 }}>{n.body}</div><div style={{ color: '#706e6b', fontSize: 11 }}>{n.at}</div></div>))}
          </div>)}
        </div>
        <div ref={mRef} style={{ position: 'relative' }}>
          <button className="tool" onClick={() => setMe(!me)} title="View profile"><span className="avatar">ED</span></button>
          {me && (<div className="mm-dd" style={{ right: 0, top: 38 }}><div className="it"><b>Eric Dalton</b></div><div style={{ padding: '0 14px 8px', color: '#706e6b' }}>System Administrator (sandbox)</div>
            <div className="sep" /><div className="it" onClick={() => { if (confirm('Restart the sandbox? Your progress will be reset.')) { sessionStorage.removeItem('mm_state'); location.hash = ''; location.reload(); } }}><Icon n="refresh" />Restart sandbox</div></div>)}
        </div>
      </div>
    </div>
  );
}

const TABS: [string, string, string][] = [['Accounts', '/o/Account/list', 'Account'], ['Contacts', '/o/Contact/list', 'Contact'], ['Engagements', '/o/Opportunity/list', 'Opportunity'],
  ['Leads', '/o/Lead/list', 'Lead'], ['Reports', '/reports', 'report'], ['Dashboards', '/dashboards', 'dashboard']];

export function AppNav({ route }: { route: Route }) {
  const { act } = useStore();
  const [launch, setLaunch] = useState(false); const ref = useOutside(launch, () => setLaunch(false));
  const cur = route.parts[0] === 'reports' || route.parts[0] === 'report' ? 'report' : route.parts[0] === 'dashboards' || route.parts[0] === 'dashboard' ? 'dashboard' : route.parts[1];
  return (
    <div className="mm-nav">
      <div ref={ref} style={{ position: 'relative', display: 'flex' }}>
        <button className="waffle" title="App Launcher" onClick={() => setLaunch(!launch)}><Icon n="apps" cls="lg" /></button>
        {launch && (<div className="mm-dd" style={{ left: 0, top: 40, width: 320 }}><div style={{ padding: '6px 14px', fontWeight: 700 }}>App Launcher</div>
          <div className="it" onClick={() => { setLaunch(false); go('/o/Account/list'); }}><Icon n="check" />Private Wealth <span style={{ color: '#706e6b', marginLeft: 'auto' }}>current</span></div>
          {['Sales', 'Service', 'Marketing', 'Analytics Studio'].map((a) => (<div key={a} className="it dis" onClick={() => { setLaunch(false); act.boundary(`The ${a} app`); }}><Icon n="lock" />{a}</div>))}
        </div>)}
      </div>
      <div className="appname">Private Wealth</div>
      {TABS.map(([lab, to, key]) => (<div key={lab} data-guide={`tab-${lab}`} className={`tab ${cur === key ? 'on' : ''}`} onClick={() => go(to)}>{lab}<Icon n="chevrondown" /></div>))}
    </div>
  );
}

export function SetupNav({ route }: { route: Route }) {
  const om = route.parts[1] === 'om'; const agent = route.parts[1] === 'agent'; const { s } = useStore();
  return (
    <div className="mm-nav">
      <button className="waffle" data-guide="app-back" onClick={() => go('/o/Account/list')} title="Back to Private Wealth"><Icon n="apps" cls="lg" /></button>
      <div className="appname">Setup</div>
      <div data-guide="setup-home-tab" className={`tab ${!om && !agent && route.parts[1] !== 'audit' ? 'on' : ''}`} onClick={() => go('/setup/home')}>Home</div>
      <div data-guide="setup-om-tab" className={`tab ${om ? 'on' : ''}`} onClick={() => go('/setup/om')}>Object Manager<Icon n="chevrondown" /></div>
      {s.chat.length > 0 && (<div data-guide="setup-agent-tab" className={`tab ${agent ? 'on' : ''}`} onClick={() => go('/setup/agent')}><Icon n="einstein" />Setup with Agentforce</div>)}
    </div>
  );
}
