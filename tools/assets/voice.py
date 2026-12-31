"""Finishes the ElevenLabs recordings for the game. In: a folder of one wav per line. Out: public/assets/vo/*.mp3 and vo.json.
Performances were directed line by line with Eleven v4 audio tags and cut from long takes; this only ages, places and levels them.
Usage: voice.py <folder of wav>"""
import sys,os,glob,json,re,subprocess,numpy as np
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets');SR=44100;src=open(os.path.join(A,'../../src/script.js')).read()
src=src[src.index('LINES={'):src.index('export const PEOPLE')];WHO=dict(re.findall(r"^ (\w+):\['(\w+)',",src,re.M))
# one actress plays Iri from six to fifteen: semitones up, formants with it
AGE=dict(iri6=2.3,iri8=1.6,iri10=1.0,iri12=.5,iri14=0,iri15=-.2);SHIFT=dict(toll=-1.6,orin=-.9)
ALIVE=re.compile(r'^(ec|z\d|s1|n\d)') # lines she speaks as a girl and not as a star
def run(a,f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],input=a.astype('<f4').tobytes(),capture_output=True,check=True).stdout,'<f4')
D={};TP=os.path.join(sys.argv[1],'tempo.json');TP=json.load(open(TP)) if os.path.exists(TP) else {} # a few hurried readings, eased
os.makedirs(A+'/vo',exist_ok=True)
for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    k=os.path.basename(f)[:-4];w=WHO[k];a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'<f4')
    st=AGE.get(w,SHIFT.get(w,0));F=['highpass=f=70']
    if abs(st)>.05 or k in TP:F.append(f'rubberband=pitch={2**(st/12):.5f}:tempo={TP.get(k,1)}:formant=shifted:pitchq=quality:window=standard')
    if w=='toll':F+=['bass=g=3:f=120','aecho=.9:.9:90|190|330:.20|.13|.07']
    elif w.startswith('iri') and not ALIVE.match(k):F+=['treble=g=1.5:f=6000','aecho=.95:.9:38|71:.11|.06'] # a voice inside glass
    elif k.startswith('ec'):F.append('aecho=.95:.9:55|120:.10|.06') # a room that is not there any more
    a=run(np.concatenate([a,np.zeros(int(.35*SR if 'aecho' in F[-1] else .06*SR),np.float32)]),','.join(F))
    r=np.sqrt(np.convolve(a**2,np.ones(1024)/1024,'same'));s=r[r>r.max()*.08];g=10**(-20.5/20)/np.sqrt((s**2).mean());e=np.where(r>r.max()*.006)[0];a=a[:e[-1]+int(.05*SR)]*g;n=int(.04*SR);a[-n:]=a[-n:]*np.linspace(1,0,n)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','alimiter=limit=.84:attack=3:release=60:level=false','-ar',str(SR),'-ac','1','-b:a','88k',f'{A}/vo/{k}.mp3'],input=a.astype('<f4').tobytes(),check=True);D[k]=round(len(a)/SR,2)
miss=[k for k in WHO if k not in D]
O=json.load(open(A+'/vo.json'));O.update(D);json.dump({k:O[k] for k in WHO if k in O},open(A+'/vo.json','w'));print(len(D),'lines',round(sum(D.values())),'s','missing',miss)
