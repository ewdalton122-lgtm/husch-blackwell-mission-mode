import { useState, useEffect } from 'react';
import { useStore, listFor, userName, findRec, stages, OBJ_LABEL, type Obj, type Rec, type State } from '../state/store';
import { Icon, Std } from '../ui/Icon';
import { go, type Route } from '../lib/router';

const STD: Record<Obj, string> = { Account: 'account', Contact: 'contact', Opportunity: 'opportunity', Lead: 'lead' };
const LABELS: Record<string, string> = {
  Name: 'Name', RecordType: 'Record Type', ParentId: 'Parent Account', Relationship_Owner__c: 'Relationship Owner', Practice_Group__c: 'Practice Group',
  State_of_Formation__c: 'State of Formation', OwnerId: 'Owner', CreatedById: 'Created By', LastModifiedById: 'Last Modified By',
  Conflict_Review_Status__c: 'Conflict Review Status', Conflict_Review_Date__c: 'Conflict Review Date', AccountId: 'Account Name', StageName: 'Stage',
  CloseDate: 'Close Date', Referral_Source__c: 'Referral Source', Description: 'Description', Title: 'Title', Email: 'Email', Phone: 'Phone',
  Company: 'Company', Status: 'Lead Status', LeadSource: 'Lead Source', State: 'State/Province',
};
const label = (obj: Obj, f: string) => (f === 'RecordType' ? `${OBJ_LABEL[obj][0]} Record Type` : f === 'OwnerId' ? `${OBJ_LABEL[obj][0]} Owner` : f === 'Name' && obj !== 'Lead' && obj !== 'Contact' ? `${OBJ_LABEL[obj][0]} Name` : LABELS[f] || f);
const fmtDate = (v?: string) => (v ? new Date(v.length === 10 ? v + 'T12:00:00' : v).toLocaleDateString('en-US') : '');

function Val({ s, obj, r, f }: { s: State; obj: Obj; r: Rec; f: string }) {
  const v = r[f];
  if (f === 'RecordType') return <>{r.RecordType?.Name ?? (obj === 'Opportunity' ? 'Engagement' : '')}</>;
  if (['OwnerId', 'Relationship_Owner__c', 'CreatedById', 'LastModifiedById'].includes(f)) {
    const id = f === 'CreatedById' || f === 'LastModifiedById' ? s.world.org.admin : v;
    const nm = userName(s, id); return nm ? <span className="mm-link" onClick={() => s && null}><Icon n="user" /> {nm}</span> : null;
  }
  if (['ParentId', 'AccountId', 'Referral_Source__c'].includes(f)) {
    const a = v && s.world.accounts.find((x: Rec) => x.Id === v); return a ? <span className="mm-link" onClick={() => go(`/r/Account/${a.Id}`)}>{a.Name}</span> : null;
  }
  if (f === 'CloseDate' || f === 'Conflict_Review_Date__c') return <>{fmtDate(v)}</>;
  if (f === 'Email' && v) return <span className="mm-link">{v}</span>;
  return <>{v ?? ''}</>;
}

/* ---------------- list view ---------------- */
export function ListView({ route }: { route: Route }) {
  const { s, act } = useStore();
  const obj = route.parts[1] as Obj;
  const views = (s.world.listViews as any)[obj] as any[];
  const view = views.find((v) => v.id === route.q.get('view')) || views[0];
  const [q, setQ] = useState(''); const [sort, setSort] = useState<[string, number]>(['Name', 1]); const [pick, setPick] = useState(false);
  let rows = listFor(s, obj).filter((r) => !view.filter.rt || r.RecordType?.DeveloperName === view.filter.rt);
  if (q) rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  rows = [...rows].sort((a, b) => String(a[sort[0]] ?? '').localeCompare(String(b[sort[0]] ?? '')) * sort[1]);
  return (<div className="mm-page"><div className="mm-card">
    <div className="mm-ph"><Std n={STD[obj]} size={34} /><div><div className="eyebrow">{OBJ_LABEL[obj][1]}</div>
      <h1 style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setPick(!pick)}>{view.label} <Icon n="down" />
        {pick && (<div className="mm-dd" style={{ left: 0, top: 36 }}>{views.map((v) => (<div key={v.id} className="it" onClick={() => go(`/o/${obj}/list?view=${v.id}`)}>{v.label}</div>))}</div>)}</h1></div>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
        <div className="mm-btngroup"><button className="mm-btn" onClick={() => act.boundary(`Creating new ${OBJ_LABEL[obj][1].toLowerCase()}`)}>New</button>
          <button className="mm-btn" aria-disabled onClick={() => act.boundary('Data import')}>Import</button></div>
      </div></div>
    <div style={{ display: 'flex', padding: '0 18px 10px', fontSize: 12, color: '#706e6b', alignItems: 'center' }}>{rows.length} items · Sorted by {label(obj, sort[0])}
      <input style={{ marginLeft: 'auto', border: '1px solid #c9c9c9', borderRadius: 4, padding: '5px 8px', width: 240 }} placeholder="Search this list..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <table className="mm-table"><thead><tr><th style={{ width: 36 }}></th>{view.columns.map((c: string) => (<th key={c} style={{ cursor: 'pointer' }} onClick={() => setSort([c, sort[0] === c ? -sort[1] : 1])}>{label(obj, c)} {sort[0] === c ? (sort[1] > 0 ? '↑' : '↓') : ''}</th>))}</tr></thead>
      <tbody>{rows.map((r, i) => (<tr key={r.Id}><td style={{ color: '#706e6b' }}>{i + 1}</td>{view.columns.map((c: string, k: number) => (<td key={c}>{k === 0
        ? <span className="mm-link" data-guide={`row-${r.Id}`} onClick={() => go(`/r/${obj}/${r.Id}`)}>{r.Name}</span> : <Val s={s} obj={obj} r={r} f={c} />}</td>))}</tr>))}</tbody></table>
    <div style={{ height: 12 }} /></div></div>);
}

/* ---------------- record page ---------------- */
const EDITABLE: Record<string, 'pick' | 'date'> = { Practice_Group__c: 'pick', State_of_Formation__c: 'pick', Conflict_Review_Status__c: 'pick', Conflict_Review_Date__c: 'date', Status: 'pick' };
function options(s: State, f: string) {
  if (f === 'Conflict_Review_Status__c') return ['Not Started', 'In Review', 'Cleared', 'Conflict Identified'];
  if (f === 'Status') return s.world.picklists.LeadStatus;
  return (s.world.picklists as any)[f] || [];
}

function Field({ obj, r, f }: { obj: Obj; r: Rec; f: string }) {
  const { s, act } = useStore();
  const [ed, setEd] = useState(false); const [v, setV] = useState<any>(r[f] ?? '');
  const kind = EDITABLE[f];
  const save = () => {
    setEd(false);
    const val = v === '' ? null : v;
    if (val !== (r[f] ?? null)) {
      act.update(obj, r.Id, { [f]: val }, f);
      act.toast({ kind: 'success', title: `${OBJ_LABEL[obj][0]} "${r.Name}" was saved.` });
    }
  };
  if (ed) return (<div className="mm-fld editing"><label>{label(obj, f)}</label>
    {kind === 'pick' ? (<select autoFocus value={v ?? ''} onChange={(e) => setV(e.target.value)}><option value="">--None--</option>{options(s, f).map((o: string) => <option key={o}>{o}</option>)}</select>)
      : <input autoFocus type="date" value={v ?? ''} onChange={(e) => setV(e.target.value)} />}
    <div style={{ marginTop: 6, display: 'flex', gap: 6 }}><button className="mm-btn" onClick={() => { setEd(false); setV(r[f] ?? ''); }}>Cancel</button><button className="mm-btn brand" onClick={save}>Save</button></div></div>);
  return (<div className="mm-fld"><label>{label(obj, f)}{f.startsWith('Conflict') && <Icon n="info" cls="" />}</label><div className="v"><Val s={s} obj={obj} r={r} f={f} /></div>
    <button className="pen" data-guide={`edit-${f}`} title={`Edit ${label(obj, f)}`} onClick={() => {
      if (kind) { setV(r[f] ?? ''); setEd(true); }
      else act.toast({ kind: 'info', title: 'Read-only in this sandbox', body: 'You can edit the conflict fields, picklists and lead status. Everything else is view-only.' });
    }}><Icon n="edit" /></button></div>);
}

export function RecordPage({ route }: { route: Route }) {
  const { s, d, act } = useStore();
  const fr = findRec(s, route.parts[2]); const [tab, setTab] = useState<'details' | 'related'>('details');
  const obj = fr?.[0]; const r = fr?.[1];
  useEffect(() => { setTab('details'); }, [route.path]);
  useEffect(() => {
    if (obj === 'Opportunity' && s.flags.stageAdded && String(r?.Name).startsWith('Harrington Family Trust')) act.flag('viewedPathWithStage');
  }, [route.path, s.flags.stageAdded]);
  if (!fr || !obj || !r) return <div className="mm-page"><div className="mm-card" style={{ padding: 30 }}>Record not found.</div></div>;
  const lay = (s.world.layouts as any)[obj] as { label: string; fields: string[] }[];
  const isClient = obj === 'Account' && r.RecordType?.DeveloperName === 'Client_Entity';
  const sections = [...lay];
  if (obj === 'Account' && isClient && s.flags.pageHasConflicts) sections.push({ label: 'Conflicts', fields: ['Conflict_Review_Status__c', 'Conflict_Review_Date__c'] });
  const contacts = obj === 'Account' ? s.world.contacts.filter((c: Rec) => c.AccountId === r.Id) : [];
  const engs = obj === 'Account' ? s.world.engagements.filter((e: Rec) => e.AccountId === r.Id) : [];
  const children = obj === 'Account' ? s.world.accounts.filter((a: Rec) => a.ParentId === r.Id) : [];
  const st = obj === 'Opportunity' ? stages(s) : [];
  return (<div className="mm-page" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
    <div style={{ gridColumn: '1 / 3' }} className="mm-card mm-hl">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Std n={STD[obj]} size={34} /><div><div className="eyebrow" style={{ fontSize: 13, color: '#706e6b' }}>{OBJ_LABEL[obj][0]}</div><div className="title" style={{ margin: 0 }}>{r.Name}</div></div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button className="mm-btn" onClick={() => act.toast({ kind: 'success', title: `You're following ${r.Name}.` })}><Icon n="add" /> Follow</button>
          <div className="mm-btngroup"><button className="mm-btn" onClick={() => act.toast({ kind: 'info', title: 'Use inline edit', body: 'Click the pencil next to a field to edit it in this sandbox.' })}>Edit</button>
            <button className="mm-btn" aria-disabled onClick={() => act.boundary('Deleting records')}>Delete</button>
            {obj === 'Lead' && <button className="mm-btn" aria-disabled onClick={() => act.boundary('Lead conversion')}>Convert</button>}</div></div></div>
      <div className="fields" style={{ marginTop: 14, display: 'flex', gap: 48 }}>{(s.world.highlights as any)[obj].map((f: string) => (<div key={f}><label style={{ fontSize: 12, color: '#706e6b', display: 'block' }}>{label(obj, f)}</label><span style={{ fontSize: 14 }}><Val s={s} obj={obj} r={r} f={f} /></span></div>))}</div>
    </div>
    {obj === 'Opportunity' && (<div style={{ gridColumn: '1 / 3' }} className="mm-card"><div className="mm-path">{st.map((x, i) => {
      const ci = st.indexOf(r.StageName); return (<div key={x} className={`${i < ci ? 'done' : i === ci ? 'cur' : ''} ${x === 'Referral Received' ? 'new' : ''}`} style={{ cursor: 'pointer' }}
        onClick={() => { act.update('Opportunity', r.Id, { StageName: x }, 'StageName'); act.toast({ kind: 'success', title: `Stage changed to ${x}.`, body: 'Changes stay in this sandbox.' }); }}>{i < ci ? <>✓ <span style={{ fontSize: 11, opacity: .85 }}>{x}</span></> : x}</div>);
    })}</div><div style={{ padding: '4px 22px 12px', fontSize: 13 }}><b>Stage: {r.StageName}</b></div></div>)}
    <div className="mm-card">
      <div className="mm-tabs"><div className={tab === 'details' ? 'on' : ''} onClick={() => setTab('details')}>Details</div><div className={tab === 'related' ? 'on' : ''} onClick={() => setTab('related')}>Related</div></div>
      {tab === 'details' ? sections.map((sec) => (<div key={sec.label} className={`mm-sec ${sec.label === 'Conflicts' ? 'mm-new' : ''}`}><h3><Icon n="chevrondown" />{sec.label}</h3>
        <div className="mm-grid">{sec.fields.map((f) => <Field key={f + r.Id} obj={obj} r={r} f={f} />)}</div></div>))
        : (<div className="mm-sec">{obj === 'Account' ? (<>
          <h3>Contacts ({contacts.length})</h3>{contacts.map((c: Rec) => <div key={c.Id} style={{ padding: '4px 12px' }}><span className="mm-link" onClick={() => go(`/r/Contact/${c.Id}`)}>{c.Name}</span> · {c.Title || ''}</div>)}
          <h3 style={{ marginTop: 12 }}>Engagements ({engs.length})</h3>{engs.map((e: Rec) => <div key={e.Id} style={{ padding: '4px 12px' }}><span className="mm-link" onClick={() => go(`/r/Opportunity/${e.Id}`)}>{e.Name}</span> · {e.StageName}</div>)}
          <h3 style={{ marginTop: 12 }}>Child Accounts ({children.length})</h3>{children.map((a: Rec) => <div key={a.Id} style={{ padding: '4px 12px' }}><span className="mm-link" onClick={() => go(`/r/Account/${a.Id}`)}>{a.Name}</span> · {a.State_of_Formation__c || a.RecordType?.Name}</div>)}
        </>) : <div style={{ padding: 12, color: '#706e6b' }}>No related records to show in this sandbox.</div>}</div>)}
      <div style={{ height: 10 }} /></div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {obj === 'Account' && (<div className="mm-card" style={{ padding: 14 }}><div style={{ fontSize: 16, marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}><Std n="contact" size={24} />Contacts ({contacts.length})</div>
        {contacts.slice(0, 3).map((c: Rec) => <div key={c.Id} style={{ fontSize: 13, margin: '6px 0' }}><span className="mm-link" onClick={() => go(`/r/Contact/${c.Id}`)}>{c.Name}</span><div style={{ color: '#706e6b' }}>{c.Title}</div></div>)}</div>)}
      {obj === 'Account' && (<div className="mm-card" style={{ padding: 14 }}><div style={{ fontSize: 16, marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}><Std n="opportunity" size={24} />Engagements ({engs.length})</div>
        {engs.map((e: Rec) => <div key={e.Id} style={{ fontSize: 13, margin: '6px 0' }}><span className="mm-link" onClick={() => go(`/r/Opportunity/${e.Id}`)}>{e.Name}</span><div style={{ color: '#706e6b' }}>Stage: {e.StageName} · Close: {fmtDate(e.CloseDate)}</div></div>)}</div>)}
      {obj !== 'Account' && (<div className="mm-card" style={{ padding: 14, fontSize: 13 }}><div style={{ fontSize: 16, marginBottom: 6 }}>Activity</div><div style={{ color: '#706e6b' }}>No activities to show. Logging calls and emails isn't part of this sandbox.</div></div>)}
      <div className="mm-card" style={{ padding: 14, fontSize: 13, color: '#706e6b' }} onClick={() => d({ t: 'agent', open: true })}><Icon n="einstein" /> Questions? Open Agentforce (top right) for a hint.</div>
    </div>
  </div>);
}

/* ---------------- reports & dashboards ---------------- */
export function ReportsHome() {
  const { s, act } = useStore();
  const reps = [...s.world.reports.map((r: any) => ({ id: 'engagements', name: r.name })), ...(s.flags.reportSaved ? [{ id: 'conflict', name: 'Conflict Review by Relationship Owner' }] : [])];
  return (<div className="mm-page"><div className="mm-card"><div className="mm-ph"><Std n="report" size={34} /><div><div className="eyebrow">Reports</div><h1>Private Wealth</h1></div>
    <div style={{ marginLeft: 'auto' }}><button className="mm-btn brand" data-guide="new-report" onClick={() => {
      if (!s.flags.pageHasConflicts) return act.toast({ kind: 'warning', title: 'Dana\'s report needs the conflict fields', body: 'Finish Mission 1 first.' });
      go('/cut/report');
    }}>New Report</button></div></div>
    <table className="mm-table"><thead><tr><th>Report Name</th><th>Folder</th><th>Created By</th></tr></thead><tbody>
      {reps.map((r) => <tr key={r.id}><td><span className="mm-link" data-guide={`report-${r.id}`} onClick={() => go(`/report/${r.id}`)}>{r.name}</span></td><td>Private Wealth</td><td>Eric Dalton</td></tr>)}</tbody></table><div style={{ height: 12 }} /></div></div>);
}

export function ReportRun({ route }: { route: Route }) {
  const { s, act } = useStore();
  const id = route.parts[1];
  useEffect(() => { if (id === 'conflict') act.flag('viewedReport'); }, [id]);
  if (id === 'engagements') {
    const st = stages(s); const cnt = st.map((x) => [x, s.world.engagements.filter((e: Rec) => e.StageName === x).length] as [string, number]);
    return (<div className="mm-page"><div className="mm-card"><div className="mm-ph"><Std n="report" size={34} /><div><div className="eyebrow">Report: Engagements</div><h1>PW: Engagements by Stage</h1></div></div>
      <table className="mm-table" style={{ width: 520, margin: '0 18px 18px' }}><thead><tr><th>Stage</th><th>Record Count</th></tr></thead><tbody>{cnt.map(([x, n]) => <tr key={x}><td>{x}</td><td>{n}</td></tr>)}</tbody></table></div></div>);
  }
  if (!s.flags.reportSaved) return <div className="mm-page"><div className="mm-card" style={{ padding: 30 }}>This report hasn't been built yet.</div></div>;
  const ents = s.world.accounts.filter((a: Rec) => a.RecordType?.DeveloperName === 'Client_Entity');
  const owners: string[] = [...new Set<string>(ents.map((a: Rec) => userName(s, a.Relationship_Owner__c)))].sort();
  const sts = ['-', 'In Review', 'Cleared', 'Not Started', 'Conflict Identified'].filter((x) => x === '-' || ents.some((a: Rec) => a.Conflict_Review_Status__c === x));
  const key = (a: Rec) => a.Conflict_Review_Status__c || '-';
  return (<div className="mm-page"><div className="mm-card"><div className="mm-ph"><Std n="report" size={34} /><div><div className="eyebrow">Report: Accounts</div><h1>Conflict Review by Relationship Owner</h1></div></div>
    <div style={{ padding: '0 18px', fontSize: 12, color: '#706e6b' }}>Total Records <div style={{ fontSize: 18, color: '#181818' }}>{ents.length}</div></div>
    <table className="mm-table" style={{ width: 'auto', margin: '10px 18px' }}><thead><tr><th>Relationship Owner</th>{sts.map((x) => <th key={x}>{x}</th>)}<th>Total</th></tr></thead>
      <tbody>{owners.map((o) => { const mine = ents.filter((a: Rec) => userName(s, a.Relationship_Owner__c) === o);
        return <tr key={o}><td className="mm-link">{o}</td>{sts.map((x) => <td key={x}>{mine.filter((a: Rec) => key(a) === x).length}</td>)}<td><b>{mine.length}</b></td></tr>; })}
        <tr><td><b>Total</b></td>{sts.map((x) => <td key={x}><b>{ents.filter((a: Rec) => key(a) === x).length}</b></td>)}<td><b>{ents.length}</b></td></tr></tbody></table>
    <div style={{ padding: '10px 18px 4px', fontSize: 14 }}>Details ({ents.length} Rows)</div>
    <table className="mm-table"><thead><tr><th>Account Name</th><th>State of Formation</th><th>Parent Account</th><th>Relationship Owner</th><th>Conflict Review Status</th><th>Conflict Review Date</th></tr></thead>
      <tbody>{ents.map((a: Rec) => <tr key={a.Id} style={a.Name === 'Harrington Holdings LLC' ? { background: '#fffbe6' } : {}}><td><span className="mm-link" onClick={() => go(`/r/Account/${a.Id}`)}>{a.Name}</span></td><td>{a.State_of_Formation__c}</td>
        <td><Val s={s} obj="Account" r={a} f="ParentId" /></td><td>{userName(s, a.Relationship_Owner__c)}</td><td>{a.Conflict_Review_Status__c || '-'}</td><td>{fmtDate(a.Conflict_Review_Date__c) || '-'}</td></tr>)}</tbody></table>
    <div style={{ height: 14 }} /></div></div>);
}

export function Dashboards({ route }: { route: Route }) {
  const { s } = useStore();
  if (!route.parts[1]) return (<div className="mm-page"><div className="mm-card"><div className="mm-ph"><Std n="dashboard" size={34} /><div><div className="eyebrow">Dashboards</div><h1>Private Wealth</h1></div></div>
    <table className="mm-table"><thead><tr><th>Dashboard</th><th>Description</th></tr></thead><tbody><tr><td><span className="mm-link" onClick={() => go('/dashboard/pwo')}>Private Wealth Overview</span></td><td>{s.world.dashboards[0]?.description}</td></tr></tbody></table><div style={{ height: 12 }} /></div></div>);
  const st = stages(s); const cnt = st.map((x) => [x, s.world.engagements.filter((e: Rec) => e.StageName === x).length] as [string, number]);
  const max = Math.max(1, ...cnt.map((c) => c[1]));
  return (<div className="mm-page"><div className="mm-ph"><Std n="dashboard" size={34} /><div><div className="eyebrow">Dashboard</div><h1>Private Wealth Overview</h1></div></div>
    <div className="mm-card" style={{ width: 520, padding: 16 }}><div style={{ fontSize: 16, marginBottom: 12 }}>Engagements by Stage</div>
      {cnt.map(([x, n]) => (<div key={x} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0', fontSize: 13 }}><div style={{ width: 170, textAlign: 'right' }}>{x}</div>
        <div style={{ height: 24, width: `${(n / max) * 260}px`, background: '#0176d3', borderRadius: 2, color: '#fff', fontSize: 12, textAlign: 'right', paddingRight: 6, lineHeight: '24px', minWidth: n ? 18 : 0 }}>{n || ''}</div></div>))}
      <div style={{ fontSize: 12, marginTop: 10 }} className="mm-link" onClick={() => go('/report/engagements')}>View Report (PW: Engagements by Stage)</div></div></div>);
}
