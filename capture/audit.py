import json
from PIL import Image, ImageDraw
C=json.load(open('/workspace/Atlas/hb-mission/app/src/data/cutscenes.json'))
P='/workspace/Atlas/hb-mission/app/public/'
CW,CH=560,300
for sid,c in C.items():
    st=c['steps']; cols=3
    G=Image.new('RGB',(CW*cols,(CH+22)*((len(st)+cols-1)//cols)),'white'); d=ImageDraw.Draw(G)
    for i,s in enumerate(st):
        im=Image.open(P+s['img']).convert('RGB'); dd=ImageDraw.Draw(im)
        x,y=s['hot']['x'],s['hot']['y']; b=s.get('box') or {'w':156,'h':52}
        dd.rectangle([x-b['w']/2,y-b['h']/2,x+b['w']/2,y+b['h']/2],outline=(255,0,0),width=3)
        dd.ellipse([x-5,y-5,x+5,y+5],fill=(255,0,0))
        if 'target' in s:
            tx,ty=s['target']['x'],s['target']['y']; dd.rectangle([tx-90,ty-30,tx+90,ty+30],outline=(0,170,0),width=3)
        cx=min(max(0,x-CW/2),im.width-CW); cy=min(max(0,y-CH/2),im.height-CH)
        G.paste(im.crop((int(cx),int(cy),int(cx)+CW,int(cy)+CH)),((i%cols)*CW,(i//cols)*(CH+22)))
        d.text(((i%cols)*CW+4,(i//cols)*(CH+22)+CH+4),f"{i} {s['kind']} {s['label'][:55]}",fill='black')
    G.save(f'/workspace/Atlas/hb-mission/qa/audit_{sid}.jpg',quality=88)
    print(sid, len(st))
