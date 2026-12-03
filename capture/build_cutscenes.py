"""Phase 2: turn the real take-4 recording into interactive cutscenes.

For each user action in a builder segment we keep the REAL screen just before the action, the hotspot (logged
click position / drag source+target / field to type in) and advance to the next real screen. Lightning-app frames
are cropped to the main area (x < 1515) so the org's other-company assistant panel never appears.
"""
import json, os, sys, bisect
import numpy as np
from PIL import Image

TAKE = '/workspace/Atlas/hb-day2/rec/take4'
OUTD = '/workspace/Atlas/hb-mission/app/public/cutscenes'
OUTJ = '/workspace/Atlas/hb-mission/app/src/data/cutscenes.json'
ev = [json.loads(l) for l in open(f'{TAKE}/events.jsonl')]
T0 = [e for e in ev if e['ev'] == 'CLOCK_START'][-1]['t']
rel = lambda ms: (ms - T0) / 1000.0
frames = sorted(int(f[:-4]) for f in os.listdir(f'{TAKE}/frames') if f.endswith('.jpg'))
ft = [(t / 1000.0 - T0) / 1000.0 for t in frames]


def frame(s):
    i = max(0, min(bisect.bisect_right(ft, s) - 1, len(frames) - 1))
    return Image.open(f'{TAKE}/frames/{frames[i]}.jpg').convert('RGB')


def typed_region(t0, t1):
    """Where did the typed text appear? Diff the screen just before typing with a moment after it starts."""
    a = np.asarray(frame(t0 - 0.02).convert('L'), dtype=np.int16)
    for dt in (0.35, 0.6, 1.0, (t1 - t0) + 0.2):
        b = np.asarray(frame(t0 + dt).convert('L'), dtype=np.int16)
        m = np.abs(a - b) > 40
        ys, xs = np.nonzero(m)
        if len(xs) > 15:
            # first horizontal band of change = the input line (dropdowns appear below it)
            y0 = ys.min(); band = (ys >= y0) & (ys <= y0 + 34)
            bx, by = xs[band], ys[band]
            x0, x1, yy0, yy1 = int(bx.min()), int(bx.max()), int(by.min()), int(by.max())
            return {'x': (x0 + x1) / 2, 'y': (yy0 + yy1) / 2, 'w': max(40, x1 - x0 + 30), 'h': max(24, yy1 - yy0 + 18), 'x0': x0}
    return None


TYPED = {  # what the admin typed at each typing step (from the take script)
 'section label': 'Conflicts', 'filter field: Record': 'Record', 'filter field: Account Record Type': 'Account Record Type',
 'filter field: Name': 'Name', 'value: Client Entity': 'Client Entity', 'search fields: Conflict': 'Conflict',
 'stage name': 'Referral Received', 'probability': '40', 'add column State of Formation': 'State of Formation',
 'add column Parent Account': 'Parent Account', 'add column Conflict Review Date': 'Conflict Review Date',
 'group Relationship Owner': 'Relationship Owner', 'group Conflict Review Status': 'Conflict Review Status',
 'filter Account Record Type': 'Account Record Type', 'report name': 'Conflict Review by Relationship Owner',
 'search folders': 'Private Wealth'}

# friendly instructions shown in the mission card hint for each step label
HINT = {
 'Fields tab': 'Open the Fields tab', 'drag Field Section onto page': 'Drag a Field Section onto the page, under System Information',
 'section label': 'Name the section "Conflicts"', 'Add Filter': 'Add a visibility filter', 'Advanced filter': 'Choose Advanced',
 'Select field': 'Select the field to filter on', 'filter field: Record': 'Search for Record', 'Record >': 'Open Record',
 'filter field: Account Record Type': 'Search for Account Record Type', 'Account Record Type >': 'Open Account Record Type',
 'filter field: Name': 'Search for Name', 'Name': 'Pick Name', 'Done (field picker)': 'Click Done',
 'Operator': 'Open the operator list', 'Equal': 'Choose Equal', 'value: Client Entity': 'Type Client Entity',
 'Done (filter)': 'Click Done', 'search fields: Conflict': 'Search the fields for Conflict',
 'drag Conflict Review Status': 'Drag Conflict Review Status into the Conflicts section',
 'drag Conflict Review Date': 'Drag Conflict Review Date next to it', 'Save page': 'Save the page',
 'confirm Save (required-fields notice)': 'Confirm Save',
 'to picklist values': 'Scroll down to the picklist values', 'New stage value': 'Click New', 'stage name': 'Type Referral Received',
 'probability': 'Set the probability to 40', 'Save stage value': 'Save the new value', 'Reorder': 'Click Reorder',
 'select Referral Received': 'Select Referral Received', 'Up 1': 'Move it up', 'Up 2': 'Move it up again', 'Up 3': 'Keep moving it up',
 'Up 4': 'One more, until it sits above Engagement Letter Sent', 'Save order': 'Save the order', 'Sales Processes': 'Search Setup for Sales Processes',
 'open Engagement Process': 'Open the Engagement Process', 'Add to process': 'Add it to the selected stages', 'Save sales process': 'Save',
 'report type: Accounts': 'Choose the Accounts report type', 'Start Report': 'Start the report', 'auto-update preview': 'Turn on auto-update preview',
 'Filters tab': 'Open the Filters tab', 'filter field': 'Pick Account Record Type', 'value Client Entity': 'Choose Client Entity',
 'Apply filter': 'Apply', 'Save & Run': 'Click Save & Run', 'report name': 'Name the report', 'Select Folder': 'Choose a folder',
 'search folders': 'Search for Private Wealth', 'folder Private Wealth': 'Pick Private Wealth', 'confirm folder': 'Select the folder',
 'Save report': 'Save'}

SEGMENTS = {
 'appbuilder': {'from': 349.4, 'to': 486.0, 'crop': None, 'title': 'Lightning App Builder', 'end_hold': 484.0},
 'stage':      {'from': 496.2, 'to': 584.0, 'crop': None, 'title': 'Object Manager: Stage', 'end_hold': 583.0},
 'report':     {'from': 718.0, 'to': 952.0, 'crop': 1515, 'title': 'Report Builder', 'end_hold': 950.0},
}
SKIP = {'auto-update preview'}  # cosmetic toggles we let the sim do for the user
# steps where the list was re-rendering at the instant of the click: use the settled screen just before
T_OVERRIDE = {}
# rows clicked away from their label: move the hotspot onto the visible text
HOT_OVERRIDE = {'report type: Accounts': {'x': 430}}


def actions(a, b):
    out = []
    E = [e for e in ev if a <= rel(e['t']) <= b + 1 and e['ev'] in ('click', 'type', 'drag', 'scroll', 'goto', 'key')]
    i = 0
    while i < len(E):
        e = E[i]; lab = e.get('label') or ''
        if e['ev'] == 'click' and lab.endswith('(focus)'):
            base = lab[:-8]
            ty = next((x for x in E[i + 1:i + 3] if x['ev'] == 'type' and x.get('label') == base), None)
            out.append({'kind': 'type', 'label': base, 'x': e['x'], 'y': e['y'], 't': (rel(ty['t0']) - 0.02) if ty else rel(e['tc']) + 0.3,
                        'after': rel(ty['t1']) + 0.4 if ty else rel(e['tc']) + 1.5, 'text': TYPED.get(base, '')})
            i += 2 if ty else 1; continue
        if e['ev'] == 'type':
            reg = typed_region(rel(e['t0']), rel(e['t1']))
            px = next((o for o in reversed(out) if o['kind'] in ('type', 'click')), None)
            hx, hy = (reg['x0'] + 60, reg['y']) if reg else ((px['x'], px['y']) if px else (900, 500))
            st_ = {'kind': 'type', 'label': lab, 'x': hx, 'y': hy, 't': rel(e['t0']) - 0.02, 'after': rel(e['t1']) + 0.4, 'text': TYPED.get(lab, '')}
            if reg: st_['box'] = {'w': max(160, reg['w']), 'h': max(30, reg['h'])}
            out.append(st_)
        elif e['ev'] == 'click':
            if lab not in SKIP:
                out.append({'kind': 'click', 'label': lab, 'x': e['x'], 'y': e['y'], 't': rel(e['tc']) - T_OVERRIDE.get(lab, 0.03), 'after': rel(e['tc']) + 0.9})
        elif e['ev'] == 'drag':
            mv = [m for m in ev if m['ev'] == 'move' and abs(m['to']['x'] - e['sx']) < 1 and abs(m['to']['y'] - e['sy']) < 1 and m['t1'] < e['t']]
            t_start = rel(mv[-1]['t1']) if mv else rel(e['t']) - 4
            out.append({'kind': 'drag', 'label': lab, 'x': e['sx'], 'y': e['sy'], 'tx': e['dxp'], 'ty': e['dyp'],
                        't': t_start - 0.02, 'after': rel(e['t']) + 0.3})
        elif e['ev'] == 'scroll':
            out.append({'kind': 'scroll', 'label': lab, 'x': 900, 'y': 600, 't': rel(e['t']) - 1.2, 'after': rel(e['t']) + 0.6})
        elif e['ev'] == 'goto' and lab == 'Sales Processes':
            out.append({'kind': 'type', 'label': 'Sales Processes', 'x': 103, 'y': 117, 't': rel(e['t0']) - 0.5,
                        'after': rel(e['t']) + 5.5, 'text': 'Sales Processes', 'quickfind': True})
        i += 1
    return out


cuts = {}
for sid, seg in SEGMENTS.items():
    os.makedirs(f'{OUTD}/{sid}', exist_ok=True)
    acts = actions(seg['from'], seg['to'])
    steps = []
    for k, a in enumerate(acts):
        im = frame(a['t'])
        if seg['crop']:
            im = im.crop((0, 0, seg['crop'], 1080))
        fn = f'{k:02d}.webp'; im.save(f'{OUTD}/{sid}/{fn}', 'WEBP', quality=78, method=5)
        hs = {'x': a['x'], 'y': a['y']}
        hs.update(HOT_OVERRIDE.get(a['label'], {}))
        st = {'img': f'cutscenes/{sid}/{fn}', 'kind': a['kind'], 'label': a['label'], 'hint': HINT.get(a['label'], a['label']),
              'hot': hs, 't': round(a['t'], 2)}
        if a['kind'] == 'drag':
            st['target'] = {'x': a['tx'], 'y': a['ty']}
        if a['kind'] == 'type':
            st['text'] = a['text']
        if a.get('box'):
            st['box'] = a['box']
        steps.append(st)
    im = frame(seg['end_hold'])
    if seg['crop']:
        im = im.crop((0, 0, seg['crop'], 1080))
    im.save(f'{OUTD}/{sid}/end.webp', 'WEBP', quality=78, method=5)
    cuts[sid] = {'title': seg['title'], 'width': seg['crop'] or 1920, 'height': 1080, 'steps': steps,
                 'end': f'cutscenes/{sid}/end.webp', 'realSeconds': round(seg['to'] - seg['from'], 1)}
    print(sid, len(steps), 'steps', [s['kind'][0] for s in steps])
json.dump(cuts, open(OUTJ, 'w'), indent=1)
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUTD) for f in fs)
print('cutscenes size', round(tot / 1e6, 1), 'MB')
