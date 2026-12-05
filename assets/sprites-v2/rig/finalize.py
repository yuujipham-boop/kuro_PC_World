import sys,json,os; sys.path.insert(0,'_tools')
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W,H=360,512; AX,GY=180,496
N=12; FPS=12; STRIDE=129.6  # px of ground travel per 12-frame cycle at scale 1
PHASE=['contact','down','down','passing','passing','reach','contact','down','down','passing','passing','reach']
EXPR=['happy','laugh','blink','surprised','focus','sleepy','pout','embarrassed','talk']
bgc=(222,226,236)
def scene(f,k_px):
    bg=Image.new('RGBA',(W,H),bgc+(255,)); d=ImageDraw.Draw(bg)
    d.line([(0,GY+1),(W,GY+1)],fill=(150,155,172,255),width=2)
    step=36
    off=k_px%(step*2)
    for x in range(-step*2,W+step*2,step*2):
        xx=x-off; d.line([(xx,GY+9),(xx+16,GY+9)],fill=(165,170,188,255),width=3)
    bg.alpha_composite(f); return bg
def load_walk(c): return [Image.open(f'frames/{c}/{c}-walk-{i+1}.png').convert('RGBA') for i in range(N)]
def load_old(c): return [Image.open(f'frames-old/{c}-walk-{i+1}.png').convert('RGBA') for i in range(8)]
def save_gif(frames,path,dur):
    p=[f.convert('RGB').convert('P',palette=Image.ADAPTIVE,colors=220) for f in frames]
    p[0].save(path,save_all=True,append_images=p[1:],duration=dur,loop=0,disposal=2)
try: FONT=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
except: FONT=None
for c in ['kuro','yuki']:
    w=load_walk(c); per=STRIDE/N
    fr=[scene(w[k%N],k*per) for k in range(N*3)]
    save_gif(fr,f'{c}-walk.gif',83)
# compare: time based 25fps (40ms), 3s
panels=[]
T=75
olds={c:load_old(c) for c in ['kuro','yuki']}; news={c:load_walk(c) for c in ['kuro','yuki']}
out=[]
sc=0.62
pw,ph=int(W*sc),int(H*sc)
for k in range(T):
    t=k*0.04
    canvas=Image.new('RGB',(pw*4,ph+26),bgc)
    d=ImageDraw.Draw(canvas)
    x=0
    for c in ['kuro','yuki']:
        for kind in ['old','new']:
            if kind=='old': f=olds[c][int(t*11)%8]
            else: f=news[c][int(t*FPS)%N]
            im=scene(f,t*STRIDE*FPS/FPS).convert('RGB').resize((pw,ph),Image.LANCZOS)  # ground 129.6 px/s
            canvas.paste(im,(x,26)); d.text((x+8,4),f'{c} {kind} walk',fill=(40,40,60),font=FONT); x+=pw
    out.append(canvas)
save_gif(out,'walk-compare.gif',40)
# manifest
m=json.load(open('manifest.json'))
for c in ['kuro','yuki']:
    m['characters'][c]['walk']={'sheet':f'{c}-walk-sheet.png','frames':N,'frameSize':[W,H],'fps':FPS,'loop':True,'facing':'right',
        'phases':PHASE,'files':[f'frames/{c}/{c}-walk-{i+1}.png' for i in range(N)],
        'strideCyclePx':STRIDE,'strideNote':'Ground travel per full 12-frame cycle at sprite scale 1 so that stance feet do not skate: move the character at STRIDE*fps/12 px/s (=~130 px/s at 12fps) or scale fps accordingly (px/s = 129.6 * fps/12).',
        'legOrder':'frame 1 = near-leg heel strike (near leg = the one drawn in front); frames 7 = far-leg heel strike',
        'method':'puppet rig: AI body + cut-out legs (thigh/shin/foot IK), arms swinging, hair/skirt/tail/ear lag'}
m['usageHints']['walkStride']='129.6px per 12-frame cycle at scale 1 (12fps => ~130px/s); lower fps => scale speed proportionally'
json.dump(m,open('manifest.json','w'),indent=2)
# contact sheet
TH=0.5; tw,th=int(W*TH),int(H*TH); cols=12; pad=6; lab=22
sheetW=cols*(tw+pad)+pad; rowH=th+pad+lab
rows=[]
for c in ['kuro','yuki']:
    names=['idle']+EXPR
    rows.append((f'{c} expressions',[Image.open(f'frames/{c}/{c}-{n}.png') for n in names],names))
    rows.append((f'{c} walk v3 rig (12 frames, facing right)',w if False else load_walk(c),[f'w{i+1}' for i in range(N)]))
    br=[Image.open(f'frames/{c}/{c}-idle-breath-{i}.png') for i in range(1,5)]
    rows.append((f'{c} idle breathing + talk',br+[Image.open(f'frames/{c}/{c}-talk.png')],['b1','b2','b3','b4','talk']))
sh=Image.new('RGB',(sheetW,len(rows)*(rowH+lab)+40),(128,128,128)); d=ImageDraw.Draw(sh)
d.text((8,8),'Kuro PC World — sprites v2 (expressions / walk rig / breathing)',fill=(30,30,30),font=FONT)
y=34
for title,ims,labs in rows:
    d.text((8,y),title,fill=(20,20,20),font=FONT); y+=lab
    for i,(im,l) in enumerate(zip(ims,labs)):
        x=pad+i*(tw+pad); tile=Image.new('RGBA',(tw,th),(110,110,110,255))
        tile.alpha_composite(im.convert('RGBA').resize((tw,th),Image.LANCZOS)); sh.paste(tile.convert('RGB'),(x,y)); d.text((x+2,y+th),l,fill=(20,20,20),font=FONT)
    y+=rowH
sh.crop((0,0,sheetW,y)).save('contact-sheet-v2.png')
print('ok')
