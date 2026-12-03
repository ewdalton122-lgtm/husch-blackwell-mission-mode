"""Phase 1: scan the Private Wealth demo org (read-only) into world.json for Mission Mode.
The world holds the BASELINE (no conflict fields, no Referral Received); missions create those in the sim."""
import json, subprocess, os, datetime, random

ORG = 'salesforce-trial-org-request-manage-4-zi6wzg'
OUT = '/workspace/Atlas/hb-mission/app/src/data/world.json'
os.makedirs(os.path.dirname(OUT), exist_ok=True)


def q(soql, tooling=False):
    cmd = ['sf', 'data', 'query', '--target-org', ORG, '--json', '--query', soql] + (['--use-tooling-api'] if tooling else [])
    r = json.loads(subprocess.run(cmd, capture_output=True, text=True).stdout)
    recs = r['result']['records']
    for x in recs:
        x.pop('attributes', None)
        for v in x.values():
            if isinstance(v, dict):
                v.pop('attributes', None)
    return recs


def describe(obj):
    r = json.loads(subprocess.run(['sf', 'sobject', 'describe', '--sobject', obj, '--target-org', ORG, '--json'],
                                  capture_output=True, text=True).stdout)['result']
    return r


PW_RT = ('Client_Entity', 'Household', 'Referral_Source')
users = q("SELECT Id, Name, FirstName, LastName, Title, Email FROM User WHERE LastName IN ('Whitfield','Reyes','Marlowe','Thackeray','Dalton') AND IsActive = true")
accounts = q("SELECT Id, Name, RecordType.DeveloperName, RecordType.Name, ParentId, Relationship_Owner__c, Practice_Group__c, "
             "State_of_Formation__c, OwnerId, CreatedDate, LastModifiedDate, Description FROM Account "
             "WHERE RecordType.DeveloperName IN ('Client_Entity','Household','Referral_Source') ORDER BY Name")
aids = "','".join(a['Id'] for a in accounts)
contacts = q(f"SELECT Id, FirstName, LastName, Name, Title, Email, Phone, AccountId FROM Contact WHERE AccountId IN ('{aids}') ORDER BY LastName")
engs = q("SELECT Id, Name, AccountId, StageName, CloseDate, OwnerId, Referral_Source__c, Description, CreatedDate FROM Opportunity "
         "WHERE RecordType.DeveloperName = 'Engagement' ORDER BY Name")
reports = q("SELECT Id, Name, DeveloperName, FolderName, Description FROM Report WHERE FolderName = 'Private Wealth'")
dashboards = q("SELECT Id, Title, Description FROM Dashboard WHERE Title = 'Private Wealth Overview'")

acc_d = describe('Account'); opp_d = describe('Opportunity')
def pick(d, name):
    f = [x for x in d['fields'] if x['name'] == name][0]
    return [v['value'] for v in f['picklistValues'] if v['active']]

# Object Manager (view-only): a few objects with their fields, baseline only (hide the conflict fields + deleted copies)
def fields(d):
    return [{'label': f['label'], 'api': f['name'], 'type': f['type']} for f in d['fields']
            if not f['name'].startswith('Conflict_Review')][:80]
objects = {'Account': {'label': 'Account', 'fields': fields(acc_d)}, 'Opportunity': {'label': 'Engagement', 'fields': fields(opp_d)}}
for o in ('Contact', 'Lead'):
    objects[o] = {'label': o, 'fields': fields(describe(o))}

# fictional leads (prospective clients); NOT the SDO lead data
random.seed(7)
LEADS = [
 ('Margaret', 'Okonkwo-Hale', 'Hale Family Office', 'Estate plan review for blended family', 'Meridian CPA Partners'),
 ('Theodore', 'Vasquez', 'Vasquez Ranch Holdings LLC', 'Entity formation for ranch succession', 'Website'),
 ('Priya', 'Raman', 'Raman Dental Group', 'Buy-sell agreement and trust funding', 'Stonebridge Private Bank'),
 ('Charles', 'Whitcombe', 'Whitcombe Heritage Trust', 'Trust administration after a death in the family', 'Referral: existing client'),
 ('Lena', 'Brandt', 'Brandt Logistics Group', 'Family business succession plan', 'Meridian CPA Partners'),
 ('Samuel', 'Achterberg', 'Achterberg Farms', 'Farm succession and land trust', 'Seminar'),
 ('Grace', 'Liu', 'Liu Family Foundation', 'Private foundation governance', 'Website'),
 ('Daniel', 'Moreau', 'Moreau Vineyards LLC', 'Gifting strategy and LLC restructuring', 'Stonebridge Private Bank'),
 ('Hannah', 'Kowalski', None, 'Wills and powers of attorney', 'Website'),
 ('Isaac', 'Ferreira', 'Ferreira Real Estate Partners', 'Dynasty trust for real estate holdings', 'Referral: existing client'),
 ('Olivia', 'Sandoval', 'Sandoval Medical Holdings', 'Asset protection review', 'Meridian CPA Partners'),
 ('Victor', 'Nakamura', 'Nakamura Family Office', 'Generational wealth transfer planning', 'Seminar'),
 ('Ruth', 'Eberhardt', None, 'Special needs trust for a grandchild', 'Website'),
 ('Marcus', 'Delacroix', 'Delacroix Capital LLC', 'Entity formation (Delaware vs Missouri)', 'Stonebridge Private Bank'),
 ('Evelyn', 'Strand', 'Strand Timber Co.', 'Business sale and estate tax planning', 'Referral: existing client'),
]
STATUS = ['New', 'Working', 'Working', 'Nurturing', 'New']
STATES = ['MO', 'KS', 'NE', 'CO', 'IL', 'MO', 'TX']
owners = [u for u in users if u['LastName'] in ('Whitfield', 'Marlowe', 'Thackeray')]
leads = []
for i, (fn, ln, co, need, src) in enumerate(LEADS):
    o = owners[i % len(owners)]
    leads.append({'Id': f'00QSIM{i:09d}', 'FirstName': fn, 'LastName': ln, 'Name': f'{fn} {ln}', 'Company': co or f'{fn} {ln}',
                  'Title': 'Principal' if co else None, 'Status': STATUS[i % len(STATUS)], 'LeadSource': src,
                  'Description': need, 'State': STATES[i % len(STATES)], 'OwnerId': o['Id'],
                  'Email': f'{fn.lower()}.{ln.lower().replace("-", "")}@example.com', 'Phone': f'(816) 555-0{100 + i}',
                  'CreatedDate': (datetime.date(2026, 11, 3) + datetime.timedelta(days=i * 2)).isoformat()})

world = {
 'org': {'name': 'Private Wealth demo org (fictional data)', 'app': 'Private Wealth', 'admin': [u for u in users if u['LastName'] == 'Dalton'][0]['Id'],
         'scannedAt': datetime.datetime.utcnow().isoformat() + 'Z'},
 'users': users,
 'accounts': [dict(a, Conflict_Review_Status__c=None, Conflict_Review_Date__c=None) for a in accounts],
 'contacts': contacts, 'engagements': engs, 'leads': leads,
 'picklists': {'Practice_Group__c': pick(acc_d, 'Practice_Group__c'), 'State_of_Formation__c': pick(acc_d, 'State_of_Formation__c'),
               'EngagementStages': ['Initial Contact', 'Consultation Scheduled', 'Engagement Letter Sent', 'Engaged', 'Closed Lost'],
               'LeadStatus': ['New', 'Working', 'Nurturing', 'Qualified', 'Unqualified']},
 'listViews': {
   'Account': [{'id': 'PW_Client_Entities', 'label': 'PW: Client Entities', 'filter': {'rt': 'Client_Entity'},
                'columns': ['Name', 'State_of_Formation__c', 'ParentId', 'Relationship_Owner__c']},
               {'id': 'PW_Households', 'label': 'PW: Households', 'filter': {'rt': 'Household'},
                'columns': ['Name', 'Relationship_Owner__c', 'Practice_Group__c']},
               {'id': 'All', 'label': 'All Private Wealth Accounts', 'filter': {},
                'columns': ['Name', 'RecordType', 'ParentId', 'Relationship_Owner__c']}],
   'Contact': [{'id': 'All', 'label': 'All Contacts', 'filter': {}, 'columns': ['Name', 'AccountId', 'Title', 'Email']}],
   'Opportunity': [{'id': 'All', 'label': 'All Engagements', 'filter': {}, 'columns': ['Name', 'AccountId', 'StageName', 'CloseDate', 'OwnerId']}],
   'Lead': [{'id': 'All', 'label': 'All Open Leads', 'filter': {}, 'columns': ['Name', 'Company', 'Status', 'LeadSource', 'OwnerId']}]},
 'layouts': {
   'Account': [{'label': 'Client Overview', 'fields': ['Name', 'Relationship_Owner__c', 'RecordType', 'Practice_Group__c', 'ParentId', 'State_of_Formation__c']},
               {'label': 'System Information', 'fields': ['OwnerId', 'LastModifiedById', 'CreatedById']}],
   'Opportunity': [{'label': 'Engagement Details', 'fields': ['Name', 'StageName', 'AccountId', 'CloseDate', 'Referral_Source__c', 'OwnerId', 'Description', 'RecordType']}],
   'Contact': [{'label': 'Contact Information', 'fields': ['Name', 'AccountId', 'Title', 'Email', 'Phone']}],
   'Lead': [{'label': 'Lead Information', 'fields': ['Name', 'Company', 'Title', 'Status', 'LeadSource', 'Email', 'Phone', 'State', 'OwnerId', 'Description']}]},
 'highlights': {'Account': ['RecordType', 'ParentId', 'Relationship_Owner__c', 'State_of_Formation__c', 'Practice_Group__c'],
                'Opportunity': ['AccountId', 'StageName', 'CloseDate', 'OwnerId', 'Referral_Source__c'],
                'Contact': ['Title', 'AccountId', 'Email', 'Phone'], 'Lead': ['Company', 'Status', 'LeadSource', 'OwnerId']},
 'reports': [{'id': r['Id'], 'name': r['Name'], 'devName': r['DeveloperName'], 'folder': r['FolderName']} for r in reports
             if r['Name'] != 'Conflict Review by Relationship Owner'],
 'dashboards': [{'id': d['Id'], 'title': d['Title'], 'description': d['Description']} for d in dashboards],
 'permissionSets': [{'api': 'Private_Wealth_Attorney', 'label': 'Private Wealth Attorney', 'description': 'Attorneys in the Private Wealth Group (demo).'},
                    {'api': 'Private_Wealth_Staff', 'label': 'Private Wealth Staff', 'description': 'Paralegals and staff in the Private Wealth Group (demo).'}],
 'objects': objects,
}
json.dump(world, open(OUT, 'w'), indent=1)
print('world.json:', {k: (len(v) if isinstance(v, list) else '') for k, v in world.items()}, os.path.getsize(OUT) // 1024, 'KB')
