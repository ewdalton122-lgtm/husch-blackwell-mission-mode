import type React from "react";
import { useRoute } from './lib/router';
import { StoreProvider } from './state/store';
import { HonestyBar, GlobalHeader, AppNav, SetupNav } from './ui/Header';
import { ListView, RecordPage, ReportsHome, ReportRun, Dashboards } from './pages/World';
import { SetupHome, AgentChat, ObjectManager, AuditTrail, useAgent } from './pages/Setup';
import { Cutscene } from './pages/Cutscene';
import { Director, MissionCard, Toasts, AgentDock, Boundary, Finale } from './ui/Engines';
import { Landing } from './pages/Landing';
import { GuideCursor } from './ui/Guide';
import { useStore } from './state/store';

function Shell() {
  const route = useRoute(); const agent = useAgent(); const { s } = useStore();
  const p = route.parts;
  if (p[0] === 'welcome' || !s.started) return (<><Landing /><Toasts /></>);
  let body: React.ReactNode;
  if (p[0] === 'cut') body = <Cutscene id={p[1]} />;
  else if (p[0] === 'setup') {
    const inner = p[1] === 'agent' ? <AgentChat agent={agent} /> : p[1] === 'om' ? <ObjectManager route={route} /> : p[1] === 'audit' ? <AuditTrail /> : <SetupHome agent={agent} />;
    body = <><GlobalHeader route={route} /><SetupNav route={route} /><div className="mm-setup">{inner}</div></>;
  } else {
    const inner = p[0] === 'r' ? <RecordPage route={route} /> : p[0] === 'reports' ? <ReportsHome /> : p[0] === 'report' ? <ReportRun route={route} />
      : p[0] === 'dashboards' || p[0] === 'dashboard' ? <Dashboards route={route} /> : <ListView route={p[0] === 'o' ? route : { ...route, parts: ['o', 'Account', 'list'] }} />;
    body = <><GlobalHeader route={route} /><AppNav route={route} />{inner}</>;
  }
  return (<>
    {p[0] !== 'cut' && <HonestyBar />}
    {body}
    <Director route={route} /><MissionCard /><Toasts />{p[0] !== 'cut' && <AgentDock />}<Boundary /><GuideCursor route={route} /><Finale />
    <div className="mm-narrow"><div><h2>Best on a larger screen</h2><p>Mission Mode is a desktop experience. Please open it on a laptop or desktop browser at least 1100px wide.</p></div></div>
  </>);
}

export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
