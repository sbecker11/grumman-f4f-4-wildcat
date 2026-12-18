import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
im=cv2.imread('kit-reference/C28.png')
roi=im[1350:3420,150:2450]
S=1.0  # work at half-res (1150x1035) then scale up 1.0
base=cv2.resize(roi,(1150,1035),interpolation=cv2.INTER_AREA)
base=cv2.cvtColor(base,cv2.COLOR_BGR2RGB)
ML,MR,MT,MB=430,430,90,40
W,H=1150+ML+MR,1035+MT+MB
img=Image.new('RGB',(W,H),(250,250,248)); img.paste(Image.fromarray(base),(ML,MT))
d=ImageDraw.Draw(img,'RGBA')
F=lambda w,s:ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s)
fb,fr,ft=F('SemiBold',21),F('Regular',17),F('Bold',30)
P=lambda x,y:(x+ML,y+MT)
INK=(25,25,30); PIN=(214,40,40); LINK=(30,100,200); BODY=(200,120,20)
def dot(p,c=PIN,r=9):
    x,y=P(*p); d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,255,235),outline=c,width=4)
def label(p,txt,sub,side,ty,c):
    x,y=P(*p)
    tx = 20 if side=='L' else W-20
    lx = ML-12 if side=='L' else ML+1150+12
    ey=ty-7  # mid-height of the title text
    tw=d.textlength(txt,font=fb)
    ex = tx+tw+10 if side=='L' else tx-tw-10
    lw = 5 if c==PIN else 4
    d.line([(x,y),(lx,ey),(ex,ey)],fill=(255,255,255,170),width=lw+4,joint='curve')  # light halo for contrast on the grey photo
    d.line([(x,y),(lx,ey),(ex,ey)],fill=c+(255,),width=lw,joint='curve')
    d.ellipse([x-5,y-5,x+5,y+5],fill=c)
    anchor='ls' if side=='L' else 'rs'
    d.text((tx,ty+2),txt,font=fb,fill=c,anchor=anchor)
    if sub: d.text((tx,ty+24),sub,font=fr,fill=(90,90,95),anchor=anchor)
# ---- joints (pins / pivots), both sides
R=dict(top=(848,72),pj=(890,655),kt=(953,764),kh=(989,905))
Lf=dict(top=(250,72),pj=(195,650),kt=(117,755),kh=(74,894))
for p in list(R.values())+list(Lf.values())+[(497,545),(553,545)]: dot(p)
# ---- right side labels (members and pins)
rs=[
 (R['top'],'C28 leg top pin','pivots in the wheel-well top (patent 16 hinge / A?)',PIN),
 ((866,300),'C28 leg, upper tube','',BODY),
 ((882,570),'C28 leg, oleo cylinder','patent 5 oleo strut',BODY),
 (R['pj'],'C28 piston / brace joint','upper rod meets the piston',PIN),
 ((922,712),'C28 piston','oleo slides; patent 5 lower end',BODY),
 (R['kt'],'C28 knee pin, top','patent axle top (P)',PIN),
 ((1003,835),'C28 knee','patent 2 axle bracket',BODY),
 (R['kh'],'C28 knee pin, heel','patent axle heel (Q)',PIN),
 ((1050,1002),'C28 axle stub','wheel mounts here',BODY),
]
ys=[110,300,470,610,690,770,850,930,1030]
for (p,t,s,c),ty in zip(rs,ys): label(p,t,s,'R',ty,c)
# ---- left side labels: rods and center structure
ls=[
 ((497,545),'C28 block ears (rod pivots)','patent 4 / 3 pivots',PIN),
 ((335,597),'C28 upper rod','block -> piston joint (brace)',LINK),
 ((520,600),'C28 center block','ties left and right rods together',BODY),
 ((300,660),'C28 middle rod','block -> knee pin top; patent yoke 4',LINK),
 ((380,770),'C28 gusset + hole','',BODY),
 ((215,800),'C28 lower rod','block -> knee pin heel; patent yoke 3',LINK),
]
ys=[470,560,650,740,830,920]
for (p,t,s,c),ty in zip(ls,ys): label(p,t,s,'L',ty,c)
d.text((20,48),'Kit part C28, front view (Trumpeter 1:32 F4F-4 #02223) - topology',font=ft,fill=INK,anchor='ls')
d.text((20,76),'Red: pins and pivots   Blue: rods   Orange: leg, knee and block bodies.   E12 crank is a separate part, not in this photo.',font=fr,fill=(90,90,95),anchor='ls')
img.save('kit-reference/C28-annotated.png')
print(img.size)
