# Listens to every line and writes how far the mouth is open, and how wide, twenty times a second -> public/assets/lips.json
import subprocess,glob,os,json,numpy as np
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets');SR=16000;H=SR//20;N=1024;out={}
fr=np.fft.rfftfreq(N,1/SR);b=lambda a,z:(fr>=a)&(fr<z);LO,MID,HI,SS=b(200,900),b(900,1700),b(1700,3400),b(4500,8000);win=np.hanning(N)
for f in sorted(glob.glob(A+'/vo/*.mp3')):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'f4');n=len(a)//H+1;a=np.concatenate([np.zeros(N//2),a,np.zeros(N+H)])
    S=np.stack([np.abs(np.fft.rfft(a[i*H:i*H+N]*win))**2 for i in range(n)]);v=S[:,LO|MID|HI].sum(1);d=10*np.log10(v+1e-9);top=np.percentile(d,93);o=np.clip((d-top+24)/24,0,1)**1.35
    ss=S[:,SS].sum(1)/(v+S[:,SS].sum(1)+1e-9);o*=1-np.clip((ss-.35)*2,0,.75) # teeth together on an s
    r=np.log10((S[:,HI].sum(1)+1e-9)/(S[:,LO].sum(1)+1e-9));m=np.median(r[o>.2]) if (o>.2).any() else 0;w=np.clip(.5+(r-m)*.55,0,1)
    # a mouth closes a little between syllables even when the sound does not
    k=np.convolve(np.pad(o,2,mode='edge'),np.ones(5)/5,'valid')[:n];o=np.clip(o+(o-k)*.9,0,1)
    out[os.path.basename(f)[:-4]]=[''.join(str(int(x*9+.5)) for x in o),''.join(str(int(x*9+.5)) for x in w)]
json.dump(out,open(A+'/lips.json','w'),separators=(',',':'));print(len(out),os.path.getsize(A+'/lips.json'))
