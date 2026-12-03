import { useEffect, useRef, useState } from 'react';
import { useStore, type State } from '../state/store';
import { Icon, Std } from '../ui/Icon';
import { go, type Route } from '../lib/router';
import { R, GUIDE, PS, type Msg, type Card } from '../data/agent';
import { match } from '../lib/intent';
import { track } from '../lib/telemetry';
import { MISSIONS, PROMPT_SUGGEST } from '../data/missions';

/* ---------------- side nav (mostly out of bounds) ---------------- */
const TREE: [string, string[]][] = [
  ['ADMINISTRATION', ['Users', 'Data', 'Email']], ['PLATFORM TOOLS', ['Apps', 'Feature Settings', 'Objects and Fields', 'Process Automation', 'User Interface', 'Custom Code', 'Environments']],
  ['SETTINGS', ['Company Settings', 'Data Classification', 'Identity', 'Security']]];
export function SideNav({ on }: { on: string }) {
  const { act } = useStore(); const [q, setQ] = useState('');
  const quick = [['View Setup Audit Trail', '/setup/audit'], ['Object Manager', '/setup/om'], ['Sales Processes', '/setup/om/Opportunity/fields']];
  const hits = q.length > 1 ? quick.filter(([l]) => l.toLowerCase().includes(q.toLowerCase())) : [];
  return (<div className="mm-sidenav"><input placeholder="Quick Find" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Quick Find" />
    {hits.map(([l, to]) => <div key={l} className="mm-link" onClick={() => { setQ(''); go(to); }}>{l}</div>)}
    {q.length > 1 && hits.length === 0 && <div style={{ color: '#706e6b' }}>Not in this sandbox</div>}
    <div className={on === 'home' ? 'on' : ''} onClick={() => go('/setup/home')}>Setup Home</div>
    {['Salesforce Foundations', 'Release Updates', 'Lightning Usage'].map((x) => <div key={x} onClick={() => act.boundary(x)}>{x}</div>)}
    {TREE.map(([h, items]) => (<div key={h} style={{ padding: 0 }}><div className="hdr">{h}</div>
      {items.map((x) => <div key={x} data-guide={x === 'Security' ? 'nav-security' : undefined} onClick={() => (x === 'Security' ? go('/setup/audit') : act.boundary(`Setup › ${x}`))}><Icon n="chevronright" /> {x}</div>)}</div>))}
  </div>);
}

/* ---------------- Agentforce engine ---------------- */
const later = (ms: number, f: () => void) => setTimeout(f, ms);
export function useAgent() {
  const { s, d, act } = useStore();
  const ref = useRef(s); ref.current = s;
  const [busy, setBusy] = useState(false);
  const say = (m: Msg | Msg[], ctx?: Partial<State['chatCtx']>, delay = 1400) => {
    setBusy(true);
    later(delay + Math.random() * 700, () => { d({ t: 'chat', msgs: Array.isArray(m) ? m : [m], ctx, savePrev: true }); setBusy(false); });
  };
  const goalHint = () => { const st = ref.current; const m = MISSIONS[st.mission.index]; const g = m?.goals.find((x) => !x.done(st)); return g ? `Next mission step: ${g.text}.` : ''; };
  const confirm = (kind: string) => {
    const st = ref.current;
    if (kind === 'fields' && !st.flags.fieldsCreated) {
      act.flag('fieldsCreated', [{ action: 'Created custom field: Conflict Review Date (Date)', section: 'Customize Accounts', ai: true },
        { action: 'Created custom field: Conflict Review Status (Picklist)', section: 'Customize Accounts', ai: true }]);
      say(R.fieldsSaved(st.chatCtx.wantAccess), { pending: st.chatCtx.wantAccess ? 'proceedAccess' : null }, 2600);
    } else if (kind === 'access' && !st.flags.staffRead) {
      act.flag('attorneyAccess', [
        { action: 'Changed permission set Private Wealth Attorney: field-level security for Account: Conflict Review Date was changed from No Access to Read/Write', section: 'Manage Users', ai: true },
        { action: 'Changed permission set Private Wealth Attorney: field-level security for Account: Conflict Review Status was changed from No Access to Read/Write', section: 'Manage Users', ai: true }]);
      act.flag('staffRead', [
        { action: 'Changed permission set Private Wealth Staff: field-level security for Account: Conflict Review Date was changed from No Access to Read Only', section: 'Manage Users', ai: true },
        { action: 'Changed permission set Private Wealth Staff: field-level security for Account: Conflict Review Status was changed from No Access to Read Only', section: 'Manage Users', ai: true }]);
      say(R.permSaved(), { pending: null }, 2400);
    } else if (kind === 'fix' && !st.flags.staffDateEdit) {
      act.flag('staffDateEdit', [{ action: 'Changed permission set Private Wealth Staff: field-level security for Account: Conflict Review Date was changed from Read Only to Read/Write', section: 'Manage Users', ai: true }]);
      say(R.fixSaved(), { pending: null }, 2200);
    }
  };
  const send = (text: string) => {
    if (!text.trim()) return;
    const st = ref.current; const m = match(text); const p = st.chatCtx.pending;
    d({ t: 'chat', msgs: [{ from: 'user', text }], savePrev: true });
    track('agent_prompt', { intent: m.intent });
    const guide = (t: string) => say({ from: 'guide', text: t }, undefined, 700);
    if (m.intent === 'yes' || (m.intent === 'devnames' && p === 'devnames')) {
      if (p === 'plan') return say(R.dataModel(), { pending: 'fields' });
      if (p === 'fields') return confirm('fields');
      if (p === 'proceedAccess') return st.chatCtx.devnames ? say(R.permDraft(), { pending: 'access' }) : say(R.askDevNames(), { pending: 'devnames' });
      if (p === 'devnames') return say(R.permDraft(), { pending: 'access', devnames: true });
      if (p === 'access') return confirm('access');
      if (p === 'fix') return confirm('fix');
      return guide(GUIDE.notRecorded(goalHint()));
    }
    if (m.intent === 'no') { d({ t: 'chat', msgs: [], ctx: { pending: null } }); return say({ from: 'agent', text: "Okay, I won't make that change. Let me know if you need anything else." }, { pending: null }, 900); }
    switch (m.intent) {
      case 'fields': case 'fields_access':
        if (st.flags.fieldsCreated) return guide('Sandbox guide: the Conflict Review fields already exist. ' + goalHint());
        return say(R.plan(m.intent === 'fields_access'), { pending: 'plan', wantAccess: m.intent === 'fields_access', devnames: m.devnames });
      case 'access': case 'devnames':
        if (!st.flags.fieldsCreated) return guide('Sandbox guide: create the two Conflict Review fields first, then set access.');
        if (st.flags.staffRead) return guide('Sandbox guide: access is already set: attorneys can edit, staff can read. ' + goalHint());
        return m.devnames ? say(R.permDraft(), { pending: 'access', devnames: true }) : say(R.askDevNames(), { pending: 'devnames' });
      case 'stage': act.flag('askedAgentStage'); return say([R.stageCant(), { from: 'guide', text: 'Sandbox guide: this matches what the real agent told us. Follow its steps: Object Manager → Engagement → Fields & Relationships → Stage.' }]);
      case 'report': return say([R.reportCant(), { from: 'guide', text: 'Sandbox guide: build it in Report Builder: Private Wealth app → Reports → New Report.' }]);
      case 'page': return guide(GUIDE.page);
      case 'records': return guide(GUIDE.records);
      case 'picklist_value': return say(R.picklistCant());
      case 'why':
        if (!st.flags.staffRead) return guide('Sandbox guide: Jordan\'s access comes from Mission 1. Finish that first.');
        if (!m.hasId) return say([R.whyNotFound(), { from: 'guide', text: GUIDE.idTip }], { whyFails: st.chatCtx.whyFails + 1 });
        act.flag('askedWhy'); return say(R.whyAnswer(), { pending: 'whyRecs' });
      case 'fix':
        if (!st.flags.staffRead) return guide('Sandbox guide: set up the conflict fields and access first (Mission 1).');
        if (st.flags.staffDateEdit) return guide('Sandbox guide: Private Wealth Staff can already edit the review date. ' + goalHint());
        return say(R.fixDraft(), { pending: 'fix' });
      case 'changes': return guide('Sandbox guide: the plan already matches Dana\'s request. Reply "Execute the plan" to continue.');
      case 'greet': return guide(`Sandbox guide: hi! This sandbox replays real Agentforce sessions for the missions. ${goalHint()}`);
      default: track('agent_offscript', { intent: 'other' }); return guide(GUIDE.notRecorded(goalHint()));
    }
  };
  return { send, confirm, busy };
}

/* ---------------- Setup Home ---------------- */
export function SetupHome({ agent }: { agent: ReturnType<typeof useAgent> }) {
  const { s, act } = useStore(); const [t, setT] = useState('');
  useEffect(() => { act.flag('openedSetup'); }, []);
  const submit = () => { if (!t.trim()) return; agent.send(t); setT(''); go('/setup/agent'); };
  const cur = MISSIONS[s.mission.index];
  return (<div className="mm-sn"><SideNav on="home" /><div style={{ flex: 1 }}>
    <div className="mm-welcome"><h1>Welcome, <b>Eric</b></h1><div style={{ fontSize: 16, color: '#444', marginTop: 8 }}>Activate features, monitor usage, and customize almost anything. Let's get to work.</div>
      <div className="mm-prompt" data-guide="setup-prompt"><textarea placeholder="Describe your task or ask a question..." value={t} onChange={(e) => setT(e.target.value)} aria-label="Describe your task or ask a question"
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} /><button onClick={submit} title="Send"><Icon n="send" cls="lg" /></button></div>
      <div className="mm-chips">{['Access & Permissions', 'Automation & Logic', 'Objects & Fields', 'User Management'].map((c) => <span key={c} className="mm-chip">{c}</span>)}</div>
      {cur?.id === 'M1' && !s.flags.fieldsCreated && (<div style={{ marginTop: 14, fontSize: 13 }}><span className="mm-link" onClick={() => setT(PROMPT_SUGGEST)}>Not sure what to type? Use Dana's request as a starting point.</span></div>)}
    </div>
    <div style={{ padding: '10px 40px 40px' }}><div style={{ fontSize: 22, color: '#032d60', marginBottom: 10 }}>Org Health and Usage</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>{[['Guest User Exposure', 'Review and restrict guest user access.'], ['Release Updates', 'You have updates to review.'], ['User Access', 'Unused permission sets and roles.'], ['Apex', 'Usage is moderate.']].map(([h, b]) => (
        <div key={h} className="mm-card" style={{ padding: 16, fontSize: 13 }}><div style={{ fontSize: 16, marginBottom: 6 }}>{h}</div><div style={{ color: '#706e6b', minHeight: 40 }}>{b}</div>
          <button className="mm-btn" style={{ marginTop: 10 }} onClick={() => act.boundary(`Org health: ${h}`)}>Go to Page</button></div>))}</div></div>
  </div></div>);
}

/* ---------------- Setup with Agentforce chat ---------------- */
function CardView({ c, onConfirm, canConfirm }: { c: Card; onConfirm?: () => void; canConfirm?: boolean }) {
  const pill = <span className={`mm-pill ${c.status === 'Draft' ? 'draft' : 'saved'}`}>{c.status === 'Draft' ? 'Draft' : '✓ Saved'}</span>;
  if (c.kind === 'datamodel') return (<div className="mm-acard"><h4>{c.status === 'Draft' ? 'Proposed' : 'Created'} Data Model for Account Conflict Review Tracking {pill}</h4>
    <div style={{ fontSize: 13, color: '#444' }}><b>Account (2)</b> <span className="mm-pill" style={{ border: '1px solid #ccc' }}>Existing</span><div style={{ margin: '6px 0' }}>Object API Name: Account</div></div>
    <table className="mm-table"><thead><tr><th>Origin</th><th>Field Label</th><th>Field API Name</th><th>Data Type</th><th>Additional Properties</th></tr></thead><tbody>
      <tr><td><span className="mm-pill" style={{ border: '1px solid #ccc' }}>New</span></td><td>Conflict Review Status</td><td>Conflict_Review_Status__c</td><td>Picklist</td><td>Values: Not Started, In Review, Cleared, Conflict Identified (default Not Started)</td></tr>
      <tr><td><span className="mm-pill" style={{ border: '1px solid #ccc' }}>New</span></td><td>Conflict Review Date</td><td>Conflict_Review_Date__c</td><td>Date</td><td>--</td></tr></tbody></table>
    {canConfirm && <div style={{ marginTop: 10 }}><button className="mm-btn" data-guide="agent-confirm" onClick={onConfirm}>Confirm</button></div>}</div>);
  const ps = PS[c.set];
  return (<div className="mm-acard"><h4>Configure Existing Permission Set {pill}</h4><div style={{ fontSize: 13 }}>Permission Set: {ps.label}<div style={{ color: '#444', margin: '4px 0 8px' }}>API Name: <span className="mm-link">{ps.api}</span> · {ps.desc}</div>
    <div>Object Name: Account</div></div><table className="mm-table" style={{ marginTop: 6 }}><thead><tr><th>Field API Name</th><th>Read Access</th><th>Edit Access</th></tr></thead><tbody>
      {c.rows.map((r) => <tr key={r.field}><td>{r.field}</td><td>{r.read === 'Granting' ? '✓ Granting' : r.read}</td><td>{r.edit === 'Granting' ? '✓ Granting' : r.edit}</td></tr>)}</tbody></table>
    {canConfirm && <div style={{ marginTop: 10, display: 'flex', gap: 6 }}><button className="mm-btn" data-guide="agent-confirm" onClick={onConfirm}>Confirm</button><button className="mm-btn">Cancel</button></div>}</div>);
}

export function AgentChat({ agent }: { agent: ReturnType<typeof useAgent> }) {
  const { s } = useStore(); const [t, setT] = useState(''); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [s.chat.length, agent.busy]);
  const first = s.chat.find((m) => m.from === 'user')?.text || 'Setup with Agentforce';
  const lastIdx = s.chat.length - 1;
  return (<div><div style={{ background: '#fff', borderBottom: '1px solid #e5e5e5', padding: '10px 22px', fontWeight: 700, fontSize: 14 }}>✦ {first}</div>
    <div className="mm-chat">{s.chat.length === 0 && <div style={{ textAlign: 'center', color: '#706e6b', marginTop: 60 }}>Ask Agentforce from Setup Home to start a conversation.</div>}
      {s.chat.map((m, i) => m.from === 'user'
        ? (<div key={i} className="mm-bub"><div className="av u"><Icon n="user" /></div><div>{m.text}</div></div>)
        : (<div key={i} className={`mm-bub ${m.from === 'guide' ? 'guide' : ''}`}><div className="av a">{m.from === 'guide' ? <Icon n="light_bulb" /> : <Icon n="einstein" />}</div><div className="body" style={{ flex: 1 }}>
          {m.thinking && <div className="thinking">Show thinking ▸</div>}
          {m.text && <div>{m.text}</div>}
          {m.plan && (<div className="mm-plan"><b>📋 {m.plan.title}</b><ul>{m.plan.steps.map((x) => <li key={x}>{x} <span className="pend">- PENDING</span></li>)}</ul></div>)}
          {m.html && <div style={{ marginTop: 6 }} dangerouslySetInnerHTML={{ __html: m.html }} />}
          {m.cards?.map((c, k) => <CardView key={k} c={c} canConfirm={!!m.confirm && k === (m.cards!.length - 1)} onConfirm={() => agent.confirm(m.confirm!)} />)}
          {m.recs && i === lastIdx && (<div className="mm-recs"><div style={{ color: '#3e3e3c', cursor: 'default' }}>Recommendations</div>{m.recs.map((r, k) => <div key={r.label} data-guide={k === 0 ? 'agent-rec' : undefined} onClick={() => agent.send(r.reply)}>➤ {r.label}</div>)}</div>)}
        </div></div>))}
      {agent.busy && (<div className="mm-bub"><div className="av a"><Icon n="einstein" /></div><div className="thinking"><span className="mm-dots" /> Agent is thinking</div></div>)}
      <div ref={end} /></div>
    <div className="mm-chatin"><div className="box" data-guide="agent-input"><textarea placeholder="Describe your task or ask a question..." value={t} onChange={(e) => setT(e.target.value)} aria-label="Chat message input"
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); agent.send(t); setT(''); } }} /><button className="mm-btn" style={{ border: 0, alignSelf: 'flex-end' }} onClick={() => { agent.send(t); setT(''); }}><Icon n="send" /></button></div>
      <small>This tool uses generative AI, which can produce inaccurate or harmful responses. In this sandbox, responses are replays of a real session.</small></div>
  </div>);
}

/* ---------------- Object Manager (view-only) ---------------- */
export function ObjectManager({ route }: { route: Route }) {
  const { s, act } = useStore();
  const obj = route.parts[2]; const sub = route.parts[3];
  const OBJS: [string, string, string][] = [['Account', 'Account', 'Standard Object'], ['Contact', 'Contact', 'Standard Object'], ['Opportunity', 'Engagement', 'Standard Object'], ['Lead', 'Lead', 'Standard Object']];
  if (!obj) return (<div className="mm-page"><div className="mm-card"><div className="mm-ph"><Std n="setup" size={34} /><div><div className="eyebrow">Setup</div><h1>Object Manager</h1></div>
    <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}><button className="mm-btn" aria-disabled onClick={() => act.boundary('Schema Builder')}>Schema Builder</button><button className="mm-btn" aria-disabled onClick={() => act.boundary('Creating a custom object')}>Create</button></div></div>
    <table className="mm-table"><thead><tr><th>Label</th><th>API Name</th><th>Type</th></tr></thead><tbody>{OBJS.map(([api, l, ty]) => <tr key={api}><td><span className="mm-link" data-guide={`om-${api}`} onClick={() => go(`/setup/om/${api}`)}>{l}</span></td><td>{api}</td><td>{ty}</td></tr>)}
      {['Asset', 'Campaign', 'Case', 'Product', 'Quote'].map((x) => <tr key={x} style={{ color: '#aaa' }}><td><span onClick={() => act.boundary(`Object Manager › ${x}`)} style={{ cursor: 'pointer' }}>{x} <Icon n="lock" /></span></td><td>{x}</td><td>Not in sandbox</td></tr>)}</tbody></table><div style={{ height: 10 }} /></div></div>);
  const meta = (s.world.objects as any)[obj]; const label = OBJS.find((o) => o[0] === obj)?.[1] || obj;
  let fields = meta.fields as { label: string; api: string; type: string }[];
  if (obj === 'Account' && s.flags.fieldsCreated) fields = [{ label: 'Conflict Review Date', api: 'Conflict_Review_Date__c', type: 'date' }, { label: 'Conflict Review Status', api: 'Conflict_Review_Status__c', type: 'picklist' }, ...fields];
  const left = ['Details', 'Fields & Relationships', 'Page Layouts', 'Lightning Record Pages', 'Buttons, Links, and Actions', 'Compact Layouts', 'Field Sets', 'Record Types', 'Validation Rules', 'Triggers'];
  return (<div className="mm-page"><div style={{ fontSize: 12, color: '#706e6b', margin: '4px 6px' }}><span className="mm-link" onClick={() => go('/setup/om')}>SETUP › OBJECT MANAGER</span></div>
    <div style={{ fontSize: 26, margin: '0 6px 10px', color: '#032d60', fontWeight: 700 }}>{label}</div>
    <div className="mm-card" style={{ display: 'flex', minHeight: 500 }}><div style={{ width: 230, borderRight: '1px solid #eee', padding: '10px 0', fontSize: 13 }}>
      {left.map((x) => <div key={x} data-guide={x === 'Fields & Relationships' ? 'om-fields' : undefined} onClick={() => (x === 'Details' ? go(`/setup/om/${obj}`) : x === 'Fields & Relationships' ? go(`/setup/om/${obj}/fields`) : act.boundary(`${label} › ${x}`))}
        style={{ padding: '9px 18px', cursor: 'pointer', fontWeight: (x === 'Fields & Relationships') === (sub === 'fields') ? 700 : 400, color: (x === 'Fields & Relationships') === (sub === 'fields') ? '#0176d3' : undefined }}>{x}</div>)}</div>
      <div style={{ flex: 1, padding: 16 }}>{sub === 'fields' ? (<><div style={{ display: 'flex', marginBottom: 10 }}><div style={{ fontSize: 18 }}>Fields & Relationships <span style={{ fontSize: 12, color: '#706e6b' }}>{fields.length} items</span></div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}><button className="mm-btn" aria-disabled onClick={() => act.boundary('Creating fields by hand (try Agentforce instead)')}>New</button></div></div>
        <table className="mm-table"><thead><tr><th>Field Label</th><th>Field Name</th><th>Data Type</th></tr></thead><tbody>{fields.map((f) => <tr key={f.api}><td>{obj === 'Opportunity' && f.api === 'StageName'
          ? <span className="mm-link" data-guide="om-field-StageName" onClick={() => go('/cut/stage')}><b>{f.label}</b></span> : <span>{f.label}</span>}</td><td>{f.api}</td><td>{f.type}</td></tr>)}</tbody></table></>)
        : (<div style={{ fontSize: 13 }}><div style={{ fontSize: 18, marginBottom: 10 }}>Details</div><div>API Name: {obj}</div><div>Singular Label: {label}</div><div style={{ marginTop: 10, color: '#706e6b' }}>Object settings are view-only in this sandbox.</div></div>)}</div></div></div>);
}

/* ---------------- Setup Audit Trail ---------------- */
const BASELINE = [
  ['Changed Lightning Page: Private Wealth Account', 'Lightning Pages'], ['Created permission set Private Wealth Staff', 'Manage Users'], ['Created permission set Private Wealth Attorney', 'Manage Users'],
  ['Created custom field: State of Formation (Picklist)', 'Customize Accounts'], ['Created custom field: Practice Group (Picklist)', 'Customize Accounts'], ['Created custom field: Relationship Owner (Lookup)', 'Customize Accounts']];
export function AuditTrail() {
  const { s, act } = useStore();
  useEffect(() => { if (s.flags.staffDateEdit) act.flag('viewedAudit'); }, [s.flags.staffDateEdit]);
  const rows = [...s.audit, ...BASELINE.map(([action, section]) => ({ at: '12/1/2026, 7:12:40 PM', action, section, ai: false }))];
  return (<div className="mm-sn"><SideNav on="audit" /><div style={{ flex: 1, padding: 16 }}><div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}><Std n="setup" size={34} /><div><div style={{ fontSize: 12, color: '#706e6b' }}>SETUP</div><div style={{ fontSize: 24, color: '#032d60', fontWeight: 700 }}>View Setup Audit Trail</div></div></div>
    <div className="mm-card" style={{ padding: 14 }}><div style={{ fontSize: 14, marginBottom: 8 }}>The last 20 entries for your organization are listed below.</div>
      <table className="mm-table"><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Section</th><th>AI Agent</th></tr></thead><tbody>
        {rows.slice(0, 20).map((r, i) => <tr key={i} style={i < s.audit.length ? { background: '#f3f9ff' } : {}}><td style={{ whiteSpace: 'nowrap' }}>{r.at}</td><td className="mm-link">{act.adminUser}</td><td>{r.action}</td><td>{r.section}</td><td>{r.ai ? 'AdminCopilot__AgentforceForSetupV2' : ''}</td></tr>)}</tbody></table>
      <div style={{ fontSize: 12, color: '#706e6b', marginTop: 8 }}>Highlighted rows are the changes you made in this session.</div></div></div></div>);
}
