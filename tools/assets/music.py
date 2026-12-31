"""Score. One motif (Iri's: up a fifth, back a step) grows from a music box in the market to full strings at sunrise."""
import mido,subprocess,os,numpy as np,random
from mido import Message,MidiFile,MidiTrack,MetaMessage
SF='/usr/share/sounds/sf3/MuseScore_General.sf3';TPB=480;os.makedirs('mus',exist_ok=True);os.makedirs('out/mu',exist_ok=True)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def n(s):
    k=N[s[0]];i=1
    if s[1] in '#b':k+=1 if s[1]=='#' else -1;i=2
    return k+12*(int(s[i:])+1)
class Song:
    def __init__(s,bpm):s.m=MidiFile(ticks_per_beat=TPB);s.t0=MidiTrack();s.m.tracks.append(s.t0);s.t0.append(MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)));s.ch=0;s.bpm=bpm;s.end=0
    def part(s,prog,notes,vol=90,pan=64,rev=90,hum=8,drum=False,chorus=20):
        c=9 if drum else [i for i in range(16) if i!=9][s.ch];s.ch+=0 if drum else 1
        tr=MidiTrack();s.m.tracks.append(tr);ev=[]
        for t,d,p,v in notes:
            ps=p if isinstance(p,(list,tuple)) else [p]
            for i,q in enumerate(ps):
                q=n(q) if isinstance(q,str) else q;o=random.randint(0,hum)+i*random.randint(0,6);a=int(t*TPB)+o;b=int((t+d)*TPB)+o;ev+=[(a,1,q,max(1,min(127,v+random.randint(-5,5)))),(b,0,q,0)];s.end=max(s.end,t+d)
        ev.sort();
        if not drum:tr.append(Message('program_change',program=prog,channel=c))
        for cc,x in((7,vol),(10,pan),(91,rev),(93,chorus)):tr.append(Message('control_change',control=cc,value=x,channel=c))
        last=0
        for a,on,q,v in ev:tr.append(Message('note_on' if on else 'note_off',note=q,velocity=v,channel=c,time=a-last));last=a
    def save(s,name,beats,loop=True,gain=1.0,fx=''):
        s.m.save(f'mus/{name}.mid');w=f'mus/{name}.wav';subprocess.run(['fluidsynth','-ni','-g','.7','-r','44100','-o','synth.reverb.active=1','-o','synth.reverb.room-size=.82','-o','synth.reverb.level=.7','-o','synth.reverb.width=60','-F',w,SF,f'mus/{name}.mid'],check=True,capture_output=True)
        import soundfile as sf;a,sr=sf.read(w);L=int(beats*60/s.bpm*sr)
        if loop: # fold the tail over the start so it loops without a seam
            a=np.pad(a,((0,max(0,L*2-len(a))),(0,0)));t=a[L:L+min(L,sr*8)].copy();a=a[:L];a[:len(t)]+=t*np.linspace(1,.0,len(t))[:,None]**.5
        else:a=np.pad(a,((0,max(0,L-len(a))),(0,0)))
        # long hall
        rs=np.random.default_rng(1);m=int(sr*3.4);ir=rs.normal(size=(m,2))*np.exp(-np.arange(m)/sr*1.75)[:,None];ir[:int(.018*sr)]*=.1
        from scipy.signal import fftconvolve,butter,sosfilt;ir=sosfilt(butter(2,[220,5200],'bandpass',fs=sr,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum())
        src=np.concatenate([a,a]) if loop else a;wet=np.stack([fftconvolve(src[:,k],ir[:,k])[:len(src)] for k in(0,1)],1);wet=wet[L:L+len(a)] if loop else wet
        a=a*.80+wet*.42;a*=.13*gain/np.sqrt((a**2).mean());a=np.tanh(a*1.15)/1.15;sf.write(w,a,sr)
        subprocess.run(['ffmpeg','-v','error','-y','-i',w]+(['-af',fx] if fx else [])+['-c:a','libmp3lame','-b:a','96k',f'out/mu/{name}.mp3'],check=True);print(name,round(len(a)/sr,1),'s')
CH=dict(Dm=['D3','F3','A3'],Bb=['Bb2','D3','F3'],F=['F2','A2','C3'],C=['C3','E3','G3'],Gm=['G2','Bb2','D3'],Am=['A2','C3','E3'],A=['A2','C#3','E3'],D=['D3','F#3','A3'],G=['G2','B2','D3'],Em=['E2','G2','B2'],Bm=['B2','D3','F#3'],Eb=['Eb3','G3','Bb3'],Cm=['C3','Eb3','G3'],Ab=['Ab2','C3','Eb3'],Fm=['F2','Ab2','C3'],F_m=['F#2','A2','C#3'],E=['E2','G#2','B2'],Bbm=['Bb2','Db3','F3'],Db=['Db3','F3','Ab3'],Asus=['A2','D3','E3'],Csm=['C#3','E3','G#3'],B=['B2','D#3','F#3'])
def pads(seq,bars,beats=4,up=12,v=54):
    return [(i*beats,beats*1.04,[n(x)+up for x in CH[c]],v+(6 if i%4==2 else 0)) for i,c in enumerate(seq)]
def bass(seq,beats=4,v=60,oc=-12):return [(i*beats,beats*.98,n(CH[c][0])+oc,v) for i,c in enumerate(seq)]
def arp(seq,pat,step=.5,beats=4,up=24,v=50):
    o=[]
    for i,c in enumerate(seq):
        t=[n(x)+up for x in CH[c]];t=t+[t[0]+12,t[1]+12]
        for j in range(int(beats/step)):
            p=pat[j%len(pat)]
            if p is not None:o.append((i*beats+j*step,step*2.2,t[p],v+(8 if j%4==0 else 0)-(j%3)*3))
    return o
def tr(m,semi=0,t0=0,v=0,st=1):return [(t0+t*st,d*st,n(p)+semi,x+v) for t,d,p,x in m]
# Iri's theme, D minor / F: up a fifth, back a step
T=[(0,1.5,'D5',78),(1.5,.5,'A5',84),(2,2,'G5',80),(4,1.5,'F5',76),(5.5,.5,'E5',72),(6,2,'D5',74),(8,1.5,'F5',78),(9.5,.5,'C6',88),(10,2,'Bb5',84),(12,1,'A5',80),(13,1,'G5',74),(14,2,'A5',78)]
T2=[(0,1.5,'D5',80),(1.5,.5,'A5',86),(2,1.5,'G5',82),(3.5,.5,'A5',80),(4,2,'C6',90),(6,1,'A5',80),(7,1,'G5',76),(8,1.5,'F5',80),(9.5,.5,'G5',78),(10,1,'A5',84),(11,1,'F5',76),(12,1.5,'E5',76),(13.5,.5,'C5',70),(14,2,'D5',74)]
random.seed(3)
# market: music box, harp, quiet strings, clarinet
S=Song(76);q=(['Dm','Bb','F','C','Dm','F','Bb','C']*2);S.part(48,pads(q,16),62,60,100);S.part(46,arp(q,[0,1,2,3,2,1,4,2]),58,44);S.part(10,tr(T,12,0,-14)+tr(T2,12,16,-14),70,78,110);S.part(71,tr(T,0,32,-14)+tr(T2,0,48,-18),64,52,100);S.part(43,bass(q),58,64);S.part(9,[(i*8+4,3,'D6' if i%2 else 'A5',34) for i in range(8)],50,90);S.save('market',64,gain=.72)
# gardens: open, flute, harp, warm strings, 3/4
S=Song(92);q=['F','Bb','F','Dm','C','F','Bb','C']*4;b=3
S.part(49,pads(q,32,b),64,58,105);S.part(46,arp(q,[0,2,3,4,3,2],.5,b),62,40);W=[(0,2,'C5',76),(2,1,'G5',82),(3,3,'F5',80),(6,2,'A5',84),(8,1,'G5',78),(9,3,'F5',76),(12,2,'E5',74),(14,1,'F5',76),(15,3,'A5',82),(18,2,'Bb5',84),(20,1,'A5',78),(21,3,'G5',76)]
S.part(73,tr(W)+tr(W,0,24,4)+tr(W,0,72,6),76,74,110);S.part(68,tr(W,-12,48,-6),62,50,110);S.part(43,bass(q,b),60);S.part(45,[(i*3,.4,n(CH[c][0]),52) for i,c in enumerate(q)]+[(i*3+1,.3,n(CH[c][2]),40) for i,c in enumerate(q)],54,84);S.save('gardens',96,gain=.76)
# foundry: low, 5/4 pulse, anvil, brass
S=Song(84);q=['Cm','Cm','Ab','Fm','Cm','Bbm','Ab','G']*2;b=5
S.part(44,[(i*b+k*.5,.4,n(CH[c][k%3]),58+(18 if k in(0,3,6) else 0)) for i,c in enumerate(q) for k in range(10)],70,52,60);S.part(48,pads(q,16,b,0,56),64,70);S.part(43,bass(q,b,74),74);S.part(47,[(i*b+t,.8,'C2',v) for i in range(16) for t,v in((0,86),(1.5,58),(3,70))],84,64,70)
S.part(14,[(i*b*2+3,4,'C5' if i%2 else 'G4',46) for i in range(8)],66,88,110);S.part(60,[(20,3,'C4',70),(23,2,'G4',76),(25,5,'F4',74),(30,3,'Eb4',70),(33,2,'C4',66),(35,5,'D4',68),(60,3,'C4',76),(63,2,'G4',84),(65,3,'F4',84),(68,2,'Db4',78),(70,3,'Eb4',74),(73,2,'C4',70),(75,5,'D4',72)],70,56,100);S.part(0,[(i*b+t,.1,56 if t else 56,v) for i in range(16) for t,v in((1.5,0+34),(3,44))],50,96,80,drum=True);S.save('foundry',80,gain=.80)
# choir: voices, organ breath, sparse piano
S=Song(60);q=['Am','F','C','G']*3+['F','C','E','Am'];S.part(52,pads(q,16,4,12,62),84,56,120);S.part(19,pads(q,16,4,0,34),40,70,120);S.part(91,pads(q,16,4,12,40),44,64)
M=[(0,2,'A4',66),(2,2,'E5',74),(4,3,'D5',70),(7,1,'C5',64),(8,2,'C5',66),(10,2,'G5',76),(12,4,'F5',72)];S.part(53,tr(M)+tr(M,0,16,4)+tr(M,0,32,8),76,72,125);S.part(0,[(i*4+.5+j,2.5,n(CH[c][j%3])+24,38+j*3) for i,c in enumerate(q) for j in range(3)],54,46,120);S.part(14,[(i*16+8,6,'A3',44) for i in range(4)],56,90,120);S.part(43,bass(q,4,52),50);S.save('choir',64,gain=.76)
# archive: clockwork pizzicato, celesta, bassoon
S=Song(88);q=['Dm','Dm','Dm','Bb','F','C','Dm','A']+['Dm','Dm','Dm','F','Bb','C','Dm','A'];S.part(45,[(i*4+k*.5,.3,n(CH[c][[0,2,1,2][k%4]])+12,44+(12 if k%4==0 else 0)) for i,c in enumerate(q) for k in range(8)],68,46,80);S.part(8,tr(T,12,8,-22)+tr(T2,12,40,-22),60,84,120);S.part(48,pads(q,16,4,12,46),54,60,110);S.part(70,[(0,3,'D3',60),(3,1,'E3',54),(4,4,'F3',60),(8,4,'A2',58),(12,4,'Bb2',56),(24,4,'D3',58),(28,4,'C#3',58),(32,3,'D3',64),(35,1,'F3',58),(36,4,'A3',66),(40,3,'F3',64),(43,1,'A3',58),(44,4,'C4',60),(48,4,'Bb3',58),(52,4,'G3',56),(56,4,'F3',58),(60,4,'E3',56)],66,54,90);S.part(43,bass(q,4,56),56);S.part(115,[(i*.5,.1,'C6' if i%2 else 'G5',26) for i in range(128)],34,100,60);S.save('archive',64,gain=.70)
# crown climb: solo cello, then strings
S=Song(66);q=(['Dm','Bb','F','C','Dm','F','Bb','C']*2);S.part(48,pads(q,16,4,12,50),66,58,115);S.part(42,tr(T,-24,0,0)+tr(T2,-24,16,4)+tr(T,-12,32,6)+tr(T2,-12,48,6),86,60,110);S.part(52,pads(q,16,4,12,32),46,72,120);S.part(43,bass(q,4,58),60);S.part(46,arp(q,[0,None,2,None,3,None,2,None],.5,4,12,38),46,86,110);S.save('crown',64,gain=.74)
# boss
S=Song(138);q=['Dm','Dm','Bb','A','Dm','Gm','Eb','A','Dm','Bb','F','C','Dm','Gm','Eb','A'];S.part(48,[(i*4+k*.5,.38,n(CH[c][[0,2,1,2,0,2,1,0][k]])+12,66+(22 if k in(0,3,6) else 0)) for i,c in enumerate(q) for k in range(8)],84,50,70);S.part(43,[(i*4+k,.8,n(CH[c][0])-12+(12 if k==3 else 0),84) for i,c in enumerate(q) for k in range(4)],84,64,50);S.part(61,[(t0+t,d,p,v) for t0 in(0,) for t,d,p,v in((0,3,['D4','A3'],92),(3,1,['E4','A3'],84),(4,4,['F4','A3'],94),(8,3,['F4','Bb3'],92),(11,1,['E4','Bb3'],82),(12,4,['C#4','A3'],92),(16,3,['D4','A3'],94),(19,1,['F4','A3'],88),(20,4,['G4','Bb3'],98),(24,3,['G4','Eb4'],98),(27,1,['F4','Eb4'],90),(28,4,['E4','C#4'],98),(32,4,['D4','A3'],90),(36,4,['D4','Bb3'],92),(40,4,['C4','A3'],92),(44,4,['C4','G3'],94),(48,3,['D4','A3'],94),(51,1,['F4','A3'],88),(52,4,['G4','Bb3'],98),(56,3,['G4','Eb4'],98),(59,1,['F4','Eb4'],90),(60,4,['E4','C#4'],98))],82,68,80)
S.part(52,pads(q,16,4,12,84),84,60,100);S.part(47,[(i*4+t,.6,'D2' if t<3 else 'A1',v) for i in range(16) for t,v in((0,104),(1.5,84),(2.5,74),(3.5,88))],92,64,60);S.part(0,[(i*4+t,.1,p,v) for i in range(16) for t,p,v in((0,36,96),(1.5,36,70),(2,41,80),(3,41,74),(3.5,43,84))]+[(i*16,.1,49,70) for i in range(4)],66,64,70,drum=True);S.part(48,tr(T,0,32,18,1),78,74,90);S.save('boss',64,gain=.95)
# morning: the whole theme, with everyone
S=Song(72);q=['D','Bm','F_m','A','D','Bm','G','A']*3+['D','D'];MJ=[(0,1.5,'D5',74),(1.5,.5,'A5',80),(2,2,'G5',78),(4,1.5,'F#5',74),(5.5,.5,'E5',70),(6,2,'D5',72),(8,1.5,'F#5',76),(9.5,.5,'C#6',86),(10,2,'B5',84),(12,1,'A5',80),(13,1,'G5',74),(14,2,'A5',78)]
MK=[(0,1.5,'D5',80),(1.5,.5,'A5',88),(2,1.5,'G5',84),(3.5,.5,'A5',84),(4,2,'D6',96),(6,1,'C#6',88),(7,1,'A5',82),(8,1.5,'B5',88),(9.5,.5,'A5',82),(10,2,'F#5',82),(12,1.5,'G5',82),(13.5,.5,'E5',76),(14,2,'A5',86)]
S.part(10,tr(MJ,12,0,-8),66,80,110);S.part(0,tr(MJ,0,0,-10)+arp(q[:8],[0,2,3,2],1,4,12,36),66,56,110);S.part(48,pads(q[4:],22,4,12,70) and [(t+16,d,p,min(110,46+int(t*.8))) for t,d,p,v in pads(q[4:],22,4,12,70)],88,58,110);S.part(40,tr(MK,0,16,0)+tr(MJ,0,32,6)+tr(MK,0,48,14)+tr(MJ,12,64,14)+tr(MK,0,80,20),88,70,110);S.part(52,[(t+32,d,p,min(112,58+int(t*.8))) for t,d,p,v in pads(q[8:],18,4,12,70)],88,52,120);S.part(60,tr(MK,-12,64,6)+tr(MJ,-12,80,10),80,76,100);S.part(43,[(t+16,d,p,66) for t,d,p,v in bass(q[4:],4,66)],76);S.part(46,arp(q,[0,1,2,3,4,3,2,1],.5,4,12,40)[64:],64,36);S.part(47,[(64+i*4,1,'D2' if i%2==0 else 'A1',88) for i in range(9)]+[(62+k*.25,.25,'A1',50+k*6) for k in range(8)],84);S.part(0,[(64,.1,49,96),(80,.1,49,100),(96,.1,49,90)],70,64,110,drum=True);S.part(14,[(64+i*8,6,'D5' if i%2 else 'A5',70) for i in range(5)],64,90,110);S.save('morning',110,loop=False,gain=.95)
# prologue / quiet scenes
S=Song(58);q=['Dm','Am','Dm','Bb','F','C','Dm','A','Dm','Am','Dm','F','Bb','C','Dm','A'];S.part(48,pads(q,16,4,12,40),56,60,120);S.part(10,tr(T,12,8,-24)+tr(T2,12,40,-24),60,76,120);S.part(0,[(i*4+(0,1.5,3)[j],3,n(CH[c][j])+12,40+4*j) for i,c in enumerate(q) for j in range(3)],62,54,120);S.part(42,[(i*4,4.1,n(CH[c][0])+(12 if n(CH[c][0])<46 else 0),48) for i,c in enumerate(q)],64,60,120);S.save('quiet',64,gain=.62)
