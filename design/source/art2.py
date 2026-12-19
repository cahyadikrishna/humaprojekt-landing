from PIL import Image,ImageFilter,ImageOps,ImageDraw,ImageFont
import numpy as np, random
random.seed(4)
im=Image.open('photo.img').convert('RGB');W,H=im.size
m=Image.open('mask.png').convert('L').resize((W,H))
R=np.asarray(im).astype(float)/255
g=R[...,0]*.62+R[...,1]*.3+R[...,2]*.08      # red-weighted: lifts skin, keeps glasses, hair, stripes
mk=np.asarray(m)/255.
mk=mk.copy();mk[:,:int(W*.17)]=0
hair=(g<.42); 
from PIL import ImageFilter as F
near=np.asarray(m.filter(F.GaussianBlur(16)))/255.
yy=np.arange(H)[:,None]
mk=np.where((near>.06)&hair&(yy<H*.40)&(np.arange(W)[None]>W*.28),1,mk)
def blur(a,r): return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(F.GaussianBlur(r)))/255.
loc=g-blur(g,45); fine=g-blur(g,7)
t=g+loc*.55+fine*.9
lo,hi=np.percentile(t[mk>.5],[3,93]); t=np.clip((t-lo)/(hi-lo),0,1)
t=t**.62                                     # brighten mids
def cells(n,box):
    x0,y0,x1,y1=[int(v) for v in(box[0]*W,box[1]*H,box[2]*W,box[3]*H)]
    c=(x1-x0)/n;rows=int((y1-y0)/c)
    f=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).crop((x0,y0,x1,y0+int(rows*c))).resize((n,rows),Image.BOX))/255.
    return f(t),f(mk)
def save(o,col,out):
    i=Image.new('RGBA',o.size,col+(0,));i.putalpha(o);i.save(out);return i
def half(n,px,box,out,col,fade=0,invert=False):
    A,M=cells(n,box);h,w=A.shape;o=Image.new('L',(w*px,h*px),0);d=ImageDraw.Draw(o)
    for y in range(h):
        for x in range(w):
            if M[y,x]<.45: continue
            v=A[y,x] if invert else 1-A[y,x]
            v=max(v,.035)
            if fade and y>h*(1-fade):
                k=(y-h*(1-fade))/(h*fade)
                if random.random()<k**1.4: continue
            r=px*.5*min(1,v**.5*1.04)
            if r<.6: continue
            d.rectangle(((x+.5)*px-r,(y+.5)*px-r,(x+.5)*px+r-1,(y+.5)*px+r-1),fill=255)
    return save(o,col,out)
def ascii(n,px,box,out,col,invert=False,fade=0):
    A,M=cells(n,box);h,w=A.shape
    f=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',int(px*1.6),index=1)
    o=Image.new('L',(w*px,h*px),0);d=ImageDraw.Draw(o);name="CAHYADIKRISHNA"
    for y in range(h):
        for x in range(w):
            if M[y,x]<.45: continue
            v=A[y,x] if invert else 1-A[y,x]
            if fade and y>h*(1-fade) and random.random()<((y-h*(1-fade))/(h*fade))**1.4: continue
            ch=name[(x+y*5)%14] if v>.34 else (".:-+"[min(3,int(v/.34*4))])
            al=int(255*min(1,.30+v*.95)) if v>.34 else int(110+v*300)
            d.text(((x+.5)*px,(y+.5)*px),ch,font=f,fill=min(255,al),anchor='mm')
    return save(o,col,out)
BL=(16,70,255);WH=(255,255,255)
head=(.15,.12,1,1)
a=half(150,10,head,'half.png',BL,fade=.16)
b=ascii(120,14,head,'ascii.png',BL)
c=half(150,10,head,'halfw.png',WH,fade=.12,invert=True)
d=ascii(120,14,head,'asciiw.png',WH,invert=True)
o=Image.new('RGB',(2000,2000),'white')
for k,(i,bg) in enumerate([(a,WH),(b,WH),(c,BL),(d,BL)]):
    p=Image.new('RGBA',i.size,bg+(255,));p.alpha_composite(i);p=p.convert('RGB').resize((1000,int(1000*i.size[1]/i.size[0])),Image.LANCZOS);o.paste(p,((k%2)*1000,(k//2)*1000))
o.save('cmp.png');print(a.size,b.size)
# ---- final assets
def hybrid(n,px,box,out,col,invert=False,split=.60):
    A,M=cells(n,box);h,w=A.shape;o=Image.new('L',(w*px,h*px),0);d=ImageDraw.Draw(o)
    f=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',int(px*2*1.5),index=1);name="CAHYADIKRISHNA"
    for by in range(0,h-1,2):
        for bx in range(0,w-1,2):
            p=(by/h-(split-.07))/.14
            if M[by:by+2,bx:bx+2].mean()<.45: continue
            if random.random()<p:
                v=(A if invert else 1-A)[by:by+2,bx:bx+2].mean()
                if invert: v=v**1.6
                al=int(255*min(1,.28+v*1.5))
                fade=(by/h-.9)/.1
                if fade>0 and random.random()<fade: continue
                d.text(((bx+1)*px,(by+1)*px),name[(bx//2+by//2*5)%14],font=f,fill=al,anchor='mm')
            else:
                for y in(by,by+1):
                    for x in(bx,bx+1):
                        if M[y,x]<.45: continue
                        v=A[y,x]**1.5 if invert else 1-A[y,x]
                        r=px*.5*min(1,max(v,.035)**.5*1.02)
                        d.rectangle(((x+.5)*px-r,(y+.5)*px-r,(x+.5)*px+r-1,(y+.5)*px+r-1),fill=255)
    return save(o,col,out)
h1=hybrid(160,10,head,'port_blue.png',BL);h2=hybrid(160,10,head,'port_white.png',WH,invert=True)
# cut-out photo, same crop
x0,y0,x1=int(.15*W),int(.12*H),W
ph=im.convert('RGBA');ph.putalpha(Image.fromarray((mk*255).astype('uint8')).filter(F.GaussianBlur(.8)))
ph.crop((x0,y0,x1,y0+int((x1-x0)*h1.size[1]/h1.size[0]))).resize(h1.size).save('port_photo.png')
def edge(w,h,px,col,out):
    o=Image.new('L',(w,h),0);d=ImageDraw.Draw(o)
    for y in range(h//px):
        for x in range(w//px):
            k=((y+.5)/(h/px))**1.7+ .10*np.sin(x*.045)+.06*np.sin(x*.13+2)
            if random.random()<k: d.rectangle((x*px,y*px,x*px+px-1,y*px+px-1),fill=255)
    save(o,col,out)
edge(1440,120,6,BL,'edge.png')
# receipt in dots
n=44;px=12;o=Image.new('L',(n*px,56*px),0);d=ImageDraw.Draw(o)
for y in range(56):
    for x in range(n):
        ox=x-6-(y*.10)
        if not(0<=ox<30 and 3<=y<50 and not(y>46 and int(ox)%6<3)): continue
        v=.34+.3*(ox/30)
        if 8<=y<12 and 4<=ox<18: v=1
        if y in(17,18,23,24,29,30) and(4<=ox<14 or 21<=ox<26): v=1
        if 37<=y<41 and(4<=ox<12 or 17<=ox<26): v=1
        r=px*.5*v**.5; d.rectangle(((x+.5)*px-r,(y+.5)*px-r,(x+.5)*px+r-1,(y+.5)*px+r-1),fill=255)
save(o,BL,'receipt.png')
o=Image.new('RGB',(2400,1250),'white')
for k,(f,bg) in enumerate([('port_blue.png',WH),('port_white.png',BL)]):
    i=Image.open(f);p=Image.new('RGBA',i.size,bg+(255,));p.alpha_composite(i);o.paste(p.convert('RGB').resize((1200,int(1200*i.size[1]/i.size[0])),Image.LANCZOS),(k*1200,0))
o.save('cmp.png');print(h1.size)
