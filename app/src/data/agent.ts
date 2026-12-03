/* Setup with Agentforce: responses replayed from the real recorded session (take 4 and off-camera probes, Dec 2026).
   'guide' messages are the SANDBOX GUIDE (not Agentforce) and are styled differently. */

export type Card =
  | { kind: 'datamodel'; status: 'Draft' | 'Saved' }
  | { kind: 'perm'; set: 'Attorney' | 'Staff'; rows: { field: string; read: string; edit: string }[]; status: 'Draft' | 'Saved' };
export type Msg = {
  from: 'user' | 'agent' | 'guide'; text?: string; html?: string; plan?: { title: string; steps: string[] };
  cards?: Card[]; confirm?: string; recs?: { label: string; reply: string }[]; thinking?: boolean;
};

export const PS = {
  Attorney: { label: 'Private Wealth Attorney', api: 'Private_Wealth_Attorney', desc: 'Attorneys in the Private Wealth Group (demo).' },
  Staff: { label: 'Private Wealth Staff', api: 'Private_Wealth_Staff', desc: 'Paralegals and staff in the Private Wealth Group (demo).' },
};

export const R = {
  plan: (withAccess: boolean): Msg => ({
    from: 'agent', thinking: true, text: 'Building a plan for your request.',
    plan: { title: `Proposed Execution Plan (${withAccess ? 2 : 1} Step${withAccess ? 's' : ''})`, steps: [
      'Create Conflict Review Status picklist and Conflict Review Date field on Account',
      ...(withAccess ? ['Update field-level security for Conflict Review fields on Account for Private Wealth Attorney and Private Wealth Staff'] : [])] },
    html: 'Would you like to <b>make changes</b> or <b>execute the plan</b>?',
    recs: [{ label: 'Execute the plan', reply: 'Execute the plan' }, { label: 'Make changes', reply: 'Make changes' }],
  }),
  dataModel: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Please review the proposed Account fields for Conflict Review tracking. Confirm to proceed with creating these fields, or request changes if needed.',
    html: '<b>Proposed Model Summary:</b> 1 Existing Object | 2 New Fields<br/>The model extends the <b>Account</b> object, as explicitly requested, to support conflict review tracking. Two new fields—<b>Conflict Review Status</b> (Picklist) and <b>Conflict Review Date</b> (Date)—were added to capture the review stage and its completion date.',
    cards: [{ kind: 'datamodel', status: 'Draft' }], confirm: 'fields',
  }),
  fieldsSaved: (withAccess: boolean): Msg => ({
    from: 'agent', thinking: true, cards: [{ kind: 'datamodel', status: 'Saved' }],
    text: withAccess
      ? 'The new Account fields for Conflict Review Status and Conflict Review Date have been created. Ready to update field-level security for the Private Wealth Attorney and Private Wealth Staff permission sets?'
      : 'The new Account fields for Conflict Review Status and Conflict Review Date have been created.',
    recs: withAccess
      ? [{ label: 'Yes, proceed with updating field-level security', reply: 'Yes, proceed with updating field-level security' }, { label: 'No, stop here', reply: 'No, stop here' }]
      : [{ label: 'Update permission set Private Wealth Attorney to enable edit access on Conflict Review Status and Conflict Review Date', reply: 'Give Private Wealth Attorney edit access and Private Wealth Staff read-only access to both fields.' }],
  }),
  askDevNames: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'To continue, I need to know: the developer name and label for both the Private Wealth Attorney and Private Wealth Staff permission sets. Could you confirm these values, or let me know if you want to use the names "Private_Wealth_Attorney" and "Private_Wealth_Staff" for both the developer name and label?',
    recs: [{ label: 'Use Private_Wealth_Attorney as developer name and label, and Private_Wealth_Staff as developer name and label', reply: 'Use Private_Wealth_Attorney and Private_Wealth_Staff.' }],
  }),
  permDraft: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Please review the draft field-level security updates for the Private Wealth Attorney (edit access) and Private Wealth Staff (read-only access) permission sets. Confirm to apply these changes, or request adjustments if needed.',
    cards: [
      { kind: 'perm', set: 'Attorney', status: 'Draft', rows: [{ field: 'Conflict_Review_Status__c', read: 'Granting', edit: 'Granting' }, { field: 'Conflict_Review_Date__c', read: 'Granting', edit: 'Granting' }] },
      { kind: 'perm', set: 'Staff', status: 'Draft', rows: [{ field: 'Conflict_Review_Status__c', read: 'Granting', edit: '--' }, { field: 'Conflict_Review_Date__c', read: 'Granting', edit: '--' }] }],
    confirm: 'access', recs: [{ label: 'Yes, apply these changes', reply: 'Yes, apply these changes' }, { label: 'No, do not apply these changes', reply: 'No' }],
  }),
  permSaved: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Field-level security is updated: Private Wealth Attorney has edit access and Private Wealth Staff has read-only access to the Conflict Review fields on Account.',
    cards: [
      { kind: 'perm', set: 'Attorney', status: 'Saved', rows: [{ field: 'Conflict_Review_Status__c', read: 'Granting', edit: 'Granting' }, { field: 'Conflict_Review_Date__c', read: 'Granting', edit: 'Granting' }] },
      { kind: 'perm', set: 'Staff', status: 'Saved', rows: [{ field: 'Conflict_Review_Status__c', read: 'Granting', edit: '--' }, { field: 'Conflict_Review_Date__c', read: 'Granting', edit: '--' }] }],
    recs: [{ label: 'Add permission set Private_Wealth_Attorney to a permission set group', reply: 'Add Private_Wealth_Attorney to a permission set group' },
           { label: 'Assign Private_Wealth_Attorney permission set to a user', reply: 'Assign Private_Wealth_Attorney to a user' }],
  }),
  stageCant: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'I am unable to directly add the "Referral Received" value to the Opportunity Stage picklist or update the Engagement Process sales process for you. However, I can guide you through the process with clear, step-by-step instructions:',
    html: '<ol class="mm-ol"><li>Go to Setup &gt; Object Manager &gt; Opportunity &gt; Fields &amp; Relationships &gt; Stage.</li><li>Click "New" under Opportunity Stages Picklist Values.</li><li>Enter "Referral Received" as the new stage name, fill in the required details (such as probability and type), and save.</li><li>Navigate to Setup &gt; Sales Processes.</li><li>Select the "Engagement Process" and add "Referral Received" to the Selected Values list, placing it just before "Engagement Letter Sent."</li><li>Save your changes.</li></ol>',
  }),
  reportCant: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'It looks like your request is to create a custom report for Accounts with the Client Entity record type, grouped by Relationship Owner and then by Conflict Review Status, and saved in the Private Wealth folder. However, there is currently no actionable option available to build this specific report directly from here.',
    html: 'You can use Salesforce\'s Reports &amp; Dashboards feature to create the report manually:<ol class="mm-ol"><li>Go to "Reports" in Salesforce.</li><li>Click "New Report" and select the "Accounts" report type.</li><li>Add a filter for "Record Type = Client Entity."</li><li>Group rows first by "Relationship Owner," then by "Conflict Review Status."</li><li>Save the report in the "Private Wealth" folder.</li></ol>',
  }),
  picklistCant: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'To add a new value to the Conflict Review Status picklist on Account, follow these steps: In Setup, go to Object Manager. Select Account. Click Fields & Relationships, then find and select the Conflict Review Status picklist field. In the Picklist Values section, click New, enter the value, and save your changes.',
  }),
  whyNotFound: (): Msg => ({
    from: 'agent', thinking: true,
    text: "I could not complete the permission check because Jordan Reyes's account could not be found in your Salesforce org. Please verify that the user exists and that the username is correct.",
  }),
  whyAnswer: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Jordan Reyes cannot edit the Conflict Review Date field on Account because he does not have edit access to this field. He does have read access to the field, granted via the "Private Wealth Staff" permission set, but no permission set or profile currently grants him edit access.',
    html: 'Would you like help updating his permissions so he can edit this field, or do you want to review which permission sets control this access?',
    recs: [{ label: 'Yes, update his permissions', reply: 'Please give the Private Wealth Staff permission set (Private_Wealth_Staff) edit access to the Conflict Review Date field on Account.' },
           { label: "No, let's review the permission sets", reply: 'Show me the permissions in permission set Private Wealth Staff' }],
  }),
  fixDraft: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Please review the draft update to the Private Wealth Staff permission set. Confirm to grant edit access to the Conflict Review Date field on Account.',
    cards: [{ kind: 'perm', set: 'Staff', status: 'Draft', rows: [{ field: 'Conflict_Review_Date__c', read: '--', edit: 'Granting' }] }],
    confirm: 'fix', recs: [{ label: 'Proceed', reply: 'Proceed' }, { label: 'Cancel', reply: 'No' }],
  }),
  fixSaved: (): Msg => ({
    from: 'agent', thinking: true,
    text: 'Edit access to the Conflict Review Date field on Account has been granted in the Private Wealth Staff permission set. Jordan Reyes and others assigned to this permission set can now edit this field.',
    cards: [{ kind: 'perm', set: 'Staff', status: 'Saved', rows: [{ field: 'Conflict_Review_Date__c', read: '--', edit: 'Granting' }] }],
    recs: [{ label: 'Assign the Private Wealth Staff permission set to Jordan Reyes', reply: 'Assign Private Wealth Staff to Jordan Reyes' },
           { label: 'Show me the permissions in permission set Private Wealth Staff', reply: 'Show me the permissions in permission set Private Wealth Staff' }],
  }),
};

export const GUIDE = {
  idTip: "Sandbox guide: in our real recording, Agentforce found Jordan reliably when given his user ID. Jordan's user ID is 005Wt000009tdJiIAI. Try asking again with it.",
  page: "Sandbox guide: Agentforce can't place fields on Lightning pages yet (we tested it). Open a client entity, then use the gear menu → Edit Page.",
  records: "Sandbox guide: in this org, record updates by prompt weren't reliable, so this sandbox uses inline edit. Open the record and click the pencil next to the field.",
  notRecorded: (hint: string) => `Sandbox guide: this sandbox replays real Agentforce sessions for the missions, so it can't answer that one. ${hint}`,
  noStore: 'Sandbox guide: that action isn\'t part of the missions, so nothing was changed.',
  before: 'Sandbox guide: let\'s finish the current mission first. Check the mission card for the next step.',
};
