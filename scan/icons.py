import re
A='/workspace/Atlas/hb-mission/app/node_modules/@salesforce-ux/design-system/assets/icons/'
U=['add','apps','check','chevrondown','chevronright','close','down','edit','einstein','favorite','info','light_bulb','lock','notification','question','refresh','search','send','settings','user','success','warning','error']
S={'account':'account','contact':'contact','opportunity':'opportunity','lead':'lead','report':'report','dashboard':'dashboard','user':'user','setup':'settings','record':'record','home':'home'}
def sym(path):
    s=open(path).read()
    return {m.group(1): m.group(0) for m in re.finditer(r'<symbol[^>]*id="([^"]+)"[^>]*>.*?</symbol>', s, re.S)}
u=sym(A+'utility-sprite/svg/symbols.svg'); st=sym(A+'standard-sprite/svg/symbols.svg')
out=['<svg xmlns="http://www.w3.org/2000/svg" style="display:none">']
miss=[]
for n in U:
    if n in u: out.append(re.sub(r'id="[^"]+"', f'id="u-{n}"', u[n], count=1))
    else: miss.append('u:'+n)
for k,n in S.items():
    if n in st: out.append(re.sub(r'id="[^"]+"', f'id="s-{k}"', st[n], count=1))
    else: miss.append('s:'+n)
out.append('</svg>')
open('/workspace/Atlas/hb-mission/app/public/icons.svg','w').write('\n'.join(out))
print('missing', miss)
