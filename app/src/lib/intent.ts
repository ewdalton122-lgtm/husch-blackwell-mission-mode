/* Offline intent matching for the Agentforce simulator: keyword groups + required slots. No AI service. */
export type Intent = 'fields' | 'fields_access' | 'access' | 'devnames' | 'stage' | 'report' | 'page' | 'records' | 'picklist_value'
  | 'why' | 'fix' | 'yes' | 'no' | 'changes' | 'greet' | 'other';

const norm = (s: string) => ' ' + s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9_' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
const any = (t: string, ws: string[]) => ws.some((w) => t.includes(w));

export function match(raw: string): { intent: Intent; devnames: boolean; hasId: boolean } {
  const t = norm(raw);
  const devnames = /private_wealth_(attorney|staff)/.test(t);
  const hasId = /005wt000009tdjiiai|005wt000009tdji/.test(t);
  const conflict = any(t, [' conflict']);
  const fieldish = any(t, [' field', ' picklist', ' status', ' date', ' track', ' create', ' add ', ' new ']);
  const accessish = any(t, [' access', ' permission', ' fls', ' edit', ' read only', ' read-only', ' readonly', ' visible', ' visibility']);
  const who = any(t, [' attorney', ' staff', ' paralegal', ' permission set', ' private wealth']);
  if (any(t, [' why ', " can't ", ' cannot ', ' unable ', " won't ", ' not able ']) && any(t, [' jordan', ' user', ' he ', ' paralegal'])) return { intent: 'why', devnames, hasId };
  if ((any(t, [' give ', ' grant ', ' allow ', ' let ', ' update ', ' enable ', ' fix '])) && any(t, [' staff', ' jordan', ' paralegal'])
      && any(t, [' edit']) && !any(t, [' attorney'])) return { intent: 'fix', devnames, hasId };
  if (any(t, [' stage', ' referral received', ' pipeline step'])) return { intent: 'stage', devnames, hasId };
  if (any(t, [' report', ' dashboard'])) return { intent: 'report', devnames, hasId };
  if (any(t, [' waived', ' picklist value', ' new value', ' add a value', ' add value'])) return { intent: 'picklist_value', devnames, hasId };
  if (any(t, [' page layout', ' lightning page', ' record page', ' dynamic form', ' on the page', ' to the page', ' client page', ' layout'])) return { intent: 'page', devnames, hasId };
  if (any(t, [' set ', ' mark ', ' change ', ' update ']) && any(t, [' cleared', ' in review', ' delaware', ' missouri'])) return { intent: 'records', devnames, hasId };
  if (conflict && fieldish && accessish && who) return { intent: 'fields_access', devnames, hasId };
  if (conflict && fieldish) return { intent: 'fields', devnames, hasId };
  if (accessish && who) return { intent: 'access', devnames, hasId };
  if (devnames) return { intent: 'devnames', devnames, hasId };
  if (any(t, [' make changes', ' change the plan'])) return { intent: 'changes', devnames, hasId };
  if (/^ (no|nope|stop|cancel|don't)\b/.test(t) || any(t, [' do not apply', ' stop here'])) return { intent: 'no', devnames, hasId };
  if (any(t, [' yes', ' go ahead', ' proceed', ' execute', ' confirm', ' do it', ' sure', ' ok ', ' okay', ' approve', ' apply', ' looks good', ' sounds good', ' please do'])) return { intent: 'yes', devnames, hasId };
  if (any(t, [' hi ', ' hello', ' hey ', ' help', ' what can you'])) return { intent: 'greet', devnames, hasId };
  return { intent: 'other', devnames, hasId };
}
