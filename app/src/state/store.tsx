import React, { createContext, useContext, useMemo, useReducer, useRef, useEffect } from 'react';
import worldJson from '../data/world.json';
import { track } from '../lib/telemetry';
import type { Msg } from '../data/agent';

export type Rec = Record<string, any>;
export type Obj = 'Account' | 'Contact' | 'Opportunity' | 'Lead';
export const OBJ_LABEL: Record<Obj, [string, string]> = {
  Account: ['Account', 'Accounts'], Contact: ['Contact', 'Contacts'], Opportunity: ['Engagement', 'Engagements'], Lead: ['Lead', 'Leads'],
};

export type Audit = { at: string; action: string; section: string; ai?: boolean };
export type Toast = { id: number; kind: 'info' | 'success' | 'warning' | 'error'; title: string; body?: string; action?: { label: string; to: string } };
export type Note = { id: number; from: string; title: string; body: string; at: string; read: boolean; to?: string };

export type Flags = {
  fieldsCreated: boolean; attorneyAccess: boolean; staffRead: boolean; pageHasConflicts: boolean;
  askedAgentStage: boolean; stageAdded: boolean; viewedPathWithStage: boolean;
  reportSaved: boolean; viewedReport: boolean; askedWhy: boolean; staffDateEdit: boolean; viewedAudit: boolean;
  openedSetup: boolean;
};

export type State = {
  world: any;
  flags: Flags;
  audit: Audit[];
  toasts: Toast[];
  notes: Note[];
  mission: { index: number; started: number | null; goalAt: number; missionStart: number; done: string[]; times: Record<string, number> };
  visited: string[];
  nudges: { shown: number; followed: number };
  agentOpen: boolean; agentMsgs: { from: 'agent' | 'user'; text: string; to?: string; cta?: string }[];
  boundary: string | null;
  started: boolean; finished: boolean;
  chat: Msg[]; chatCtx: { pending: string | null; wantAccess: boolean; devnames: boolean; whyFails: number };
};

const startFlags: Flags = {
  fieldsCreated: false, attorneyAccess: false, staffRead: false, pageHasConflicts: false, askedAgentStage: false, stageAdded: false,
  viewedPathWithStage: false, reportSaved: false, viewedReport: false, askedWhy: false, staffDateEdit: false, viewedAudit: false, openedSetup: false,
};

const now = () => Date.now();
const stamp = () => new Date().toLocaleString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });

function init(): State {
  const w = JSON.parse(JSON.stringify(worldJson));
  return {
    world: w, flags: { ...startFlags }, audit: [], toasts: [], notes: [], visited: [],
    mission: { index: 0, started: null, goalAt: now(), missionStart: now(), done: [], times: {} },
    nudges: { shown: 0, followed: 0 }, agentOpen: false, agentMsgs: [], boundary: null, started: false, finished: false,
    chat: [], chatCtx: { pending: null, wantAccess: false, devnames: false, whyFails: 0 },
  };
}

type Action =
  | { t: 'start' } | { t: 'finish' }
  | { t: 'flag'; k: keyof Flags; v?: boolean; audit?: Audit[] }
  | { t: 'update'; obj: Obj; id: string; patch: Rec; label: string }
  | { t: 'toast'; toast: Omit<Toast, 'id'> } | { t: 'dismissToast'; id: number }
  | { t: 'note'; note: Omit<Note, 'id' | 'at' | 'read'> } | { t: 'readNotes' }
  | { t: 'visit'; route: string }
  | { t: 'goalDone'; goal: string } | { t: 'nextMission' }
  | { t: 'nudge'; followed?: boolean }
  | { t: 'agent'; open: boolean } | { t: 'agentSay'; msg: State['agentMsgs'][number] }
  | { t: 'boundary'; what: string | null }
  | { t: 'chat'; msgs: Msg[]; ctx?: Partial<State['chatCtx']>; savePrev?: boolean };

let tid = 1;
function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'start': return { ...s, started: true, mission: { ...s.mission, started: now(), goalAt: now(), missionStart: now() } };
    case 'finish': return { ...s, finished: true };
    case 'flag': {
      if (s.flags[a.k] === (a.v ?? true)) return s;
      return { ...s, flags: { ...s.flags, [a.k]: a.v ?? true }, audit: a.audit ? [...a.audit, ...s.audit] : s.audit };
    }
    case 'update': {
      const key = ({ Account: 'accounts', Contact: 'contacts', Opportunity: 'engagements', Lead: 'leads' } as const)[a.obj];
      const list = (s.world as any)[key].map((r: Rec) => (r.Id === a.id ? { ...r, ...a.patch, LastModifiedDate: new Date().toISOString() } : r));
      return { ...s, world: { ...s.world, [key]: list } as any };
    }
    case 'toast': return { ...s, toasts: [...s.toasts.slice(-1), { ...a.toast, id: tid++ }] };
    case 'dismissToast': return { ...s, toasts: s.toasts.filter((x) => x.id !== a.id) };
    case 'note': return { ...s, notes: [{ ...a.note, id: tid++, at: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), read: false }, ...s.notes] };
    case 'readNotes': return { ...s, notes: s.notes.map((n) => ({ ...n, read: true })) };
    case 'visit': return s.visited.includes(a.route) ? s : { ...s, visited: [...s.visited, a.route] };
    case 'goalDone': return s.mission.done.includes(a.goal) ? s : { ...s, mission: { ...s.mission, done: [...s.mission.done, a.goal], goalAt: now() } };
    case 'nextMission': {
      const t = Math.round((now() - s.mission.missionStart) / 1000);
      return { ...s, mission: { ...s.mission, index: s.mission.index + 1, missionStart: now(), goalAt: now(), times: { ...s.mission.times, [s.mission.index]: t } } };
    }
    case 'nudge': return { ...s, nudges: { shown: s.nudges.shown + (a.followed ? 0 : 1), followed: s.nudges.followed + (a.followed ? 1 : 0) } };
    case 'agent': return { ...s, agentOpen: a.open };
    case 'agentSay': return { ...s, agentMsgs: [...s.agentMsgs, a.msg] };
    case 'boundary': return { ...s, boundary: a.what };
    case 'chat': {
      let chat = s.chat;
      if (a.savePrev) chat = chat.map((m) => (m.cards ? { ...m, confirm: undefined, recs: undefined } : { ...m, recs: undefined }));
      return { ...s, chat: [...chat, ...a.msgs], chatCtx: { ...s.chatCtx, ...(a.ctx || {}) } };
    }
  }
}

type Ctx = { s: State; d: React.Dispatch<Action>; act: ReturnType<typeof makeActs> };
const C = createContext<Ctx>(null as any);

function makeActs(d: React.Dispatch<Action>, get: () => State) {
  const adminUser = 'eric.dalton@pw-sandbox.example';
  return {
    toast: (toast: Omit<Toast, 'id'>) => d({ t: 'toast', toast }),
    note: (note: Omit<Note, 'id' | 'at' | 'read'>) => d({ t: 'note', note }),
    flag: (k: keyof Flags, audit?: Omit<Audit, 'at'>[]) => {
      if (!get().flags[k]) track('state', { flag: k });
      d({ t: 'flag', k, audit: audit?.map((x) => ({ ...x, at: stamp() })) });
    },
    update: (obj: Obj, id: string, patch: Rec, label: string) => {
      d({ t: 'update', obj, id, patch, label });
      track('record_edit', { obj, field: Object.keys(patch).join(',') });
    },
    boundary: (what: string | null) => { if (what) track('boundary_hit', { what }); d({ t: 'boundary', what }); },
    adminUser,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, d] = useReducer(reducer, undefined, init);
  const ref = useRef(s); ref.current = s;
  const act = useMemo(() => makeActs(d, () => ref.current), []);
  return <C.Provider value={{ s, d, act }}>{children}</C.Provider>;
}
export const useStore = () => useContext(C);

/* helpers */
export function userName(s: State, id?: string) {
  const u = s.world.users.find((x: Rec) => x.Id === id); return u ? u.Name : '';
}
export function listFor(s: State, obj: Obj): Rec[] {
  return ({ Account: s.world.accounts, Contact: s.world.contacts, Opportunity: s.world.engagements, Lead: s.world.leads } as any)[obj];
}
export function findRec(s: State, id: string): [Obj, Rec] | null {
  for (const o of ['Account', 'Contact', 'Opportunity', 'Lead'] as Obj[]) {
    const r = listFor(s, o).find((x) => x.Id === id); if (r) return [o, r];
  }
  return null;
}
export function stages(s: State) {
  const st = [...s.world.picklists.EngagementStages];
  if (s.flags.stageAdded) st.splice(st.indexOf('Engagement Letter Sent'), 0, 'Referral Received');
  return st;
}
export const DE_HH = (s: State) => s.world.accounts.find((a: Rec) => a.Name === 'Harrington Holdings LLC' && a.State_of_Formation__c === 'Delaware');
export const MO_HH = (s: State) => s.world.accounts.find((a: Rec) => a.Name === 'Harrington Holdings LLC' && a.State_of_Formation__c === 'Missouri');
export const TRUST_ENG = (s: State) => s.world.engagements.find((e: Rec) => String(e.Name).startsWith('Harrington Family Trust'));

export function useTick(ms: number, fn: () => void) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => { const h = setInterval(() => f.current(), ms); return () => clearInterval(h); }, [ms]);
}
