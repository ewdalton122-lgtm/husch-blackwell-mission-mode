import type { State } from '../state/store';
import { DE_HH, MO_HH, TRUST_ENG } from '../state/store';

export type Goal = { id: string; text: string; hint: string; done: (s: State) => boolean; where: (s: State) => string; zone: RegExp };
export type Mission = {
  id: string; title: string; from: string; brief: string; goals: Goal[]; realSeconds: number; debrief: string;
};

const today = () => new Date().toISOString().slice(0, 10);
export const PROMPT_SUGGEST = 'On Account, create a picklist field called Conflict Review Status with the values Not Started, In Review, Cleared and Conflict Identified, defaulting to Not Started, and a date field called Conflict Review Date. Then give Private Wealth Attorney edit access and Private Wealth Staff read-only access to both fields.';

export const MISSIONS: Mission[] = [
  {
    id: 'M1', title: 'Track conflict review', from: 'Dana Whitfield, Partner',
    brief: 'Two different Harrington Holdings LLCs came in this week, and we nearly mixed them up. Can we track conflict review status on each client entity? Attorneys should be able to update it; staff should only see it.',
    realSeconds: 486,
    debrief: 'Two fields, two access levels and a page change. Most of it you just asked for.',
    goals: [
      { id: 'setup', text: 'Open Setup (gear icon, top right)', hint: 'Click the gear icon in the header, then Setup.', done: (s) => s.flags.openedSetup, where: () => '/setup/home', zone: /^\/(setup)/ },
      { id: 'fields', text: 'Ask Agentforce for the Conflict Review Status and Conflict Review Date fields', hint: 'Type your request in the "Describe your task" box on Setup Home, in your own words.', done: (s) => s.flags.fieldsCreated, where: () => '/setup/home', zone: /^\/setup\/(home|agent)/ },
      { id: 'access', text: 'Have Agentforce give attorneys edit access and staff read-only access', hint: 'Keep going in the Agentforce chat. Approve the drafts it shows you.', done: (s) => s.flags.attorneyAccess && s.flags.staffRead, where: () => '/setup/agent', zone: /^\/setup\/agent/ },
      { id: 'page', text: 'Put the fields on the client entity page', hint: 'Open a client entity (Accounts → PW: Client Entities), then gear icon → Edit Page.', done: (s) => s.flags.pageHasConflicts, where: (s) => `/r/Account/${DE_HH(s)?.Id}`, zone: /^\/(r\/Account|o\/Account|cut\/appbuilder)/ },
    ],
  },
  {
    id: 'M2', title: 'Add a "Referral Received" stage', from: 'Dana Whitfield, Partner',
    brief: 'Also: can we add a "Referral Received" stage ahead of the engagement letter? We want to see referrals coming in.',
    realSeconds: 126,
    debrief: 'A standard picklist change, done by hand with no code. Agentforce told you honestly that it couldn\'t do this one.',
    goals: [
      { id: 'ask', text: 'Ask Agentforce to add the Referral Received stage', hint: 'Ask on Setup Home. See what it says.', done: (s) => s.flags.askedAgentStage, where: () => '/setup/home', zone: /^\/setup\/(home|agent)/ },
      { id: 'add', text: 'Add it in Object Manager → Engagement → Fields & Relationships → Stage', hint: 'Setup → Object Manager tab → Engagement → Fields & Relationships → Stage.', done: (s) => s.flags.stageAdded, where: () => '/setup/om/Opportunity/fields', zone: /^\/(setup\/om|cut\/stage)/ },
      { id: 'path', text: 'See the new stage on the Harrington Family Trust engagement', hint: 'Engagements tab → Harrington Family Trust - Estate Plan Update.', done: (s) => s.flags.viewedPathWithStage, where: (s) => `/r/Opportunity/${TRUST_ENG(s)?.Id}`, zone: /^\/(r\/Opportunity|o\/Opportunity)/ },
    ],
  },
  {
    id: 'M3', title: 'Clear the right Harrington, then report it', from: 'Dana Whitfield, Partner',
    brief: 'The Delaware Harrington Holdings LLC is cleared as of today. The Missouri one is still in review. And I need a report of conflict status by relationship owner before Friday\'s practice meeting.',
    realSeconds: 355,
    debrief: 'Same name, different family, different owner, different status, and clearly separate in Dana\'s report.',
    goals: [
      { id: 'de', text: 'Delaware Harrington Holdings LLC: status Cleared, review date today', hint: 'Accounts → PW: Client Entities → the Delaware one. Click the pencil on Conflict Review Status.', done: (s) => DE_HH(s)?.Conflict_Review_Status__c === 'Cleared' && !!DE_HH(s)?.Conflict_Review_Date__c, where: (s) => `/r/Account/${DE_HH(s)?.Id}`, zone: /^\/(r\/Account|o\/Account)/ },
      { id: 'mo', text: 'Missouri Harrington Holdings LLC: status In Review', hint: 'Open the Missouri one (parent: Harrington Logistics Group).', done: (s) => MO_HH(s)?.Conflict_Review_Status__c === 'In Review', where: (s) => `/r/Account/${MO_HH(s)?.Id}`, zone: /^\/(r\/Account|o\/Account)/ },
      { id: 'report', text: 'Build the report: Reports → New Report', hint: 'Reports tab → New Report. Accounts, grouped by Relationship Owner, then Conflict Review Status.', done: (s) => s.flags.reportSaved, where: () => '/reports', zone: /^\/(reports|report|cut\/report)/ },
      { id: 'view', text: 'Check the two same-name entities in the report', hint: 'Look for Dana Whitfield and Owen Thackeray.', done: (s) => s.flags.viewedReport, where: () => '/report/conflict', zone: /^\/report/ },
    ],
  },
  {
    id: 'M4', title: 'A week later: "I can\'t edit this field"', from: 'Jordan Reyes, Paralegal',
    brief: 'Hi Eric, I can\'t update the Conflict Review Date on our client entities. Dana says paralegals should be able to log the date now. Can you check?',
    realSeconds: 158,
    debrief: 'A question, a sentence, an approval. That\'s maintenance now.',
    goals: [
      { id: 'why', text: 'Ask Agentforce why Jordan can\'t edit the Conflict Review Date', hint: 'Setup Home → ask in your own words. Tip: include Jordan\'s user ID (005Wt000009tdJiIAI).', done: (s) => s.flags.askedWhy, where: () => '/setup/home', zone: /^\/setup\/(home|agent)/ },
      { id: 'fix', text: 'Ask Agentforce to give Private Wealth Staff edit access to the date', hint: 'Reply in the same chat, or click "Yes, update his permissions".', done: (s) => s.flags.staffDateEdit, where: () => '/setup/agent', zone: /^\/setup\/agent/ },
      { id: 'audit', text: 'Check the Setup Audit Trail: every change, and who made it', hint: 'Setup → Quick Find: "Audit" → View Setup Audit Trail.', done: (s) => s.flags.viewedAudit, where: () => '/setup/audit', zone: /^\/setup/ },
    ],
  },
];
export { today };
