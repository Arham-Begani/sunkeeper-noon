"""Sound effects: synthesised, with a few orchestral samples layered in for weight."""
import numpy as np,soundfile as sf,subprocess,os,mido
from scipy.signal import butter,sosfilt,fftconvolve
sr=44100;os.makedirs('out/sx',exist_ok=True);rg=np.random.default_rng(5)
def t(d):return np.arange(int(d*sr))/sr
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'bandpass',fs=sr,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,'lowpass',fs=sr,output='sos'),x)
def nz(d):return rg.normal(size=int(d*sr))
def env(d,a,k):x=t(d);return np.minimum(1,x/a)*np.exp(-x*k)
def swept(f0,f1,d,k=1):x=t(d)/d;f=f0*(f1/f0)**(x**k);return np.sin(2*np.pi*np.cumsum(f)/sr)
def hall(x,d=1.6,m=.35):
    n=int(sr*d);ir=rg.normal(size=n)*np.exp(-np.arange(n)/sr*(5/d));ir=bp(ir,250,6500);ir/=np.sqrt((ir**2).sum());y=np.pad(x,(0,n));return y+m*fftconvolve(y,ir)[:len(y)]
def bell(f,d,k=1.2,par=((1,1),(2.0,.6),(2.4,.45),(3.0,.35),(4.5,.25),(5.33,.18),(6.7,.1))):x=t(d);return sum(a*np.sin(2*np.pi*f*r*x+i)*np.exp(-x*k*(1+.55*i)) for i,(r,a) in enumerate(par))
def add(*p):
    L=max(int(o*sr)+len(x) for o,x in p);y=np.zeros(L)
    for o,x in p:i=int(o*sr);y[i:i+len(x)]+=x
    return y
def out(n,x,g=.5,loop=False,br='64k'):
    x=x/np.abs(x).max()*g;
    if not loop:k=min(len(x),int(.03*sr));x[-k:]*=np.linspace(1,0,k)
    sf.write('mus/s.wav',x,sr);subprocess.run(['ffmpeg','-v','error','-y','-i','mus/s.wav','-ac','1','-b:a',br,f'out/sx/{n}.mp3'],check=True)
for i in range(4):
    th=lp(nz(.16)*env(.16,.002,42),900);cl=bp(nz(.09)*env(.09,.001,70),1800,6500);out(f'step{i}',add((0,th*1.0+0),(.012+.004*i,cl*.35),(.05,bp(nz(.07)*env(.07,.004,60),2500,7000)*.12)),.30)
    out(f'grass{i}',add((0,bp(nz(.2)*env(.2,.02,24),1400,7500)*.7),(0,lp(nz(.12)*env(.12,.003,40),500))),.24)
out('jump',add((0,bp(nz(.28)*env(.28,.03,13),500,3200)*.6),(0,swept(190,330,.16)*env(.16,.01,18)*.25)),.30)
out('land',add((0,lp(nz(.26)*env(.26,.002,20),420)*1.4),(0,bp(nz(.2)*env(.2,.004,26),1500,6000)*.3)),.42)
out('dash',add((0,bp(nz(.45)*np.sin(np.pi*np.minimum(1,t(.45)/.45))**2,700,5200)),(0,swept(520,120,.3)*env(.3,.01,9)*.25)),.38)
chord=lambda r,d,k=.9:sum(bell(r*q,d,k)*a for q,a in((1,1),(1.5,.7),(2,.6),(2.5,.4),(3,.35)))
rise=lambda d:bp(nz(d)*(t(d)/d)**2.2,900,9000)
out('open',hall(add((0,rise(.35)*.5),(.10,swept(70,150,.5)*env(.5,.02,5)*1.2),(.22,chord(293.7,2.4)*.55),(.30,chord(587.3,2.2)*.22),(.18,lp(nz(1.1)*env(1.1,.08,3),900)*.8)),2.2,.5),.60)
out('close',hall(add((0,bp(nz(.55)*env(.55,.18,7),400,4000)*.6),(0,swept(420,90,.5)*env(.5,.02,6)*.5),(.0,bell(440,1.0,4)*.18)),1.2,.35),.42)
out('stone',hall(add(*[(rg.random()*1.1*(1-.3*rg.random()),lp(nz(.22)*env(.22,.002,22+10*rg.random()),500+900*rg.random())*(.4+.6*rg.random())) for _ in range(30)],(0,lp(nz(1.6)*np.sin(np.pi*t(1.6)/1.6),130)*2.2)),1.3,.3),.5)
out('throw',add((0,bp(nz(.4)*env(.4,.05,8),1200,8000)*.7),(0,swept(500,1500,.35)*env(.35,.02,8)*.3),(0,bell(1174,.8,5)*.15)),.36)
out('catch',hall(add((0,bell(880,1.0,4)*.5),(.05,bell(1318,1.0,4)*.35)),.9,.3),.34)
out('ring',hall(add((0,bell(220,5.0,.55)),(0,bell(222.2,5.0,.55)*.6),(0,bp(nz(.05)*env(.05,.001,80),1500,8000)*.6)),3,.5),.62)
out('ringbig',hall(add((0,bell(82.4,8.5,.30)),(0,bell(83.2,8.5,.32)*.7),(0,bell(164.8,6,.6)*.35),(0,lp(nz(.6)*env(.6,.003,9),200)*1.6)),4,.55),.8)
out('kindle',hall(add(*[(i*.13,bell(f,2.6,1.6)*(.5+.08*i)) for i,f in enumerate((293.7,440,587.3,698.5,880))],(0,rise(.8)*.25)),2.4,.55),.52)
out('check',hall(add((0,bell(587,1.4,3)*.4),(.09,bell(880,1.4,3)*.3)),1.2,.35),.22)
out('hurt',add((0,swept(210,60,.3)*env(.3,.004,10)),(0,bp(nz(.24)*env(.24,.002,17),300,2500)*.8)),.5)
out('fell',hall(add((0,bp(nz(.9)*np.sin(np.pi*t(.9)/.9)**2,300,2400)*.6),(.45,chord(440,1.3,2.5)*.22)),1.2,.35),.36)
out('count',add(*[(i*.13*(1-i*.028),bell(1500+i*110,.18,26)*.6) for i in range(9)]),.32)
out('white',add((0,bell(2093,.9,5)),(0,rise(.12)*.5)),.40)
out('fire',hall(add((0,swept(1200,70,.45)*env(.45,.002,7)),(0,bp(nz(.4)*env(.4,.002,10),500,7000))),1.0,.3),.55)
out('break',hall(add((0,lp(nz(.5)*env(.5,.001,9),700)*1.5),*[(rg.random()*.45,bell(900+2600*rg.random(),.7,9)*.22) for _ in range(16)],(.08,chord(587,2.0,1.6)*.3)),2,.45),.6)
out('burn',hall(add((0,bp(nz(1.0)*env(1.0,.05,4.5),1500,9000)*.8),(0,swept(700,180,.8)*env(.8,.03,4)*.18)),1.2,.35),.36)
wx=t(1.6);out('wraith',hall(bp(nz(1.6)*np.sin(np.pi*wx/1.6)**1.5,300,1400)*(1+.6*np.sin(2*np.pi*5.5*wx))+.25*np.sin(2*np.pi*(196+7*np.sin(2*np.pi*4*wx))*wx)*np.sin(np.pi*wx/1.6)**2,1.6,.5),.34)
out('stitch',hall(add((0,rise(1.7)*.45),(0,swept(147,587,1.8,.8)*np.sin(np.pi*np.minimum(1,t(1.8)/1.8))*.35),*[(.25+i*.15,bell(f,1.6,2.4)*.28) for i,f in enumerate((587,659,880,1174,1318,1760,2349))]),2,.5),.5)
out('gate',hall(add((0,lp(nz(1.8)*env(1.8,.05,2.2),180)*2),(.1,chord(220,2.6,1.1)*.4)),2,.45),.55)
out('boom',hall(add((0,swept(130,34,.7)*env(.7,.002,5)*1.6),(0,lp(nz(.6)*env(.6,.001,8),900))),1.5,.4),.72)
out('pulse',hall(add((0,swept(48,92,.55)*env(.55,.06,5)*1.4),(0,bp(nz(.5)*env(.5,.08,6),200,1200)*.5)),1.2,.35),.5)
out('chain',hall(add(*[(i*.05+rg.random()*.03,bell(520+1400*rg.random(),.5,13)*.4) for i in range(16)],(0,swept(190,40,.7)*env(.7,.002,5)*1.3),(.2,chord(293.7,2.8,1)*.4)),2.6,.5),.7)
out('ui',bell(1174,.35,16)*1.0,.16);out('dim',add((0,swept(240,170,.22)*env(.22,.01,12))),.24)
x=t(9);w=bp(nz(9),160,900)*(.6+.4*np.sin(2*np.pi*x/9*2))+bp(nz(9),900,3600)*.22*(.5+.5*np.sin(2*np.pi*x/9*3+1));k=int(1.2*sr);w[:k]=w[:k]*np.linspace(0,1,k)+w[-k:]*np.linspace(1,0,k);out('wind',w[:-k],.42,True)
x=t(6);w=bp(nz(6),500,5200)*(.8+.2*np.sin(2*np.pi*x/6*4));k=int(.8*sr);w[:k]=w[:k]*np.linspace(0,1,k)+w[-k:]*np.linspace(1,0,k);out('rush',w[:-k],.42,True)
x=t(8);w=lp(nz(8),240)*2+sum(bp(nz(8),900,5000)*0 for _ in range(1));cr=np.zeros(len(x))
for _ in range(150):i=rg.integers(0,len(x)-2000);cr[i:i+1500]+=bp(nz(1500/sr)*env(1500/sr,.0005,190),900,8000)*rg.random()
w=w+cr*1.6;k=int(1*sr);w[:k]=w[:k]*np.linspace(0,1,k)+w[-k:]*np.linspace(1,0,k);out('forge',w[:-k],.4,True)

# loose things knocking about: struck wood, fired clay, brass, stone, cloth and fruit
def modal(d,fs,ks,amps,click=.2,hi=(900,7000)):x=t(d);return add((0,sum(a*np.sin(2*np.pi*f*x+i)*np.exp(-x*k) for i,(f,k,a) in enumerate(zip(fs,ks,amps)))),(0,bp(nz(.03)*env(.03,.0006,140),*hi)*click))
out('hit_wood',add((0,modal(.34,[148,262,395,610,905],[26,34,44,60,80],[1,.8,.5,.35,.2],.5)),(0,lp(nz(.1)*env(.1,.001,45),500)*1.2)),.40)
out('hit_clay',modal(.42,[640,1130,1720,2480,3300],[22,28,36,44,60],[1,.7,.5,.3,.2],.35,(2500,9000)),.26)
out('hit_brass',modal(1.1,[520,1235,2110,3080,4400],[4.5,6,8,11,15],[1,.6,.45,.3,.2],.25,(2500,9000)),.24)
out('hit_stone',add((0,lp(nz(.16)*env(.16,.001,38),1300)*1.3),(0,modal(.12,[310,720,1500],[60,70,90],[1,.6,.4],.5))),.36)
out('hit_soft',add((0,lp(nz(.14)*env(.14,.003,36),620)*1.2),(0,bp(nz(.06)*env(.06,.002,60),900,3000)*.2)),.22)
out('hit_break',add((0,bp(nz(.05)*env(.05,.0005,90),1500,9000)*1.2),*[(float(rg.uniform(.005,.34)**1.2),modal(.22,[rg.uniform(900,2600)*q for q in (1,1.7,2.6)],[34,44,60],[1,.6,.4],.2,(3000,9000))*rg.uniform(.15,.7)) for _ in range(16)]),.34)
