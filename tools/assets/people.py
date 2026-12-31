"""Sculpts the cast as signed distance fields, polygonises, decimates in Blender, and writes one packed file.
z is forward, y is up, metres. Bones are shared by every character."""
import numpy as np,json,bpy,sys
from skimage import measure
rng=np.random.default_rng(7)
# ---- distance helpers (P is N,3)
def ell(P,c,r):
    q=(P-c)/r;k=np.linalg.norm(q,axis=1);k2=np.linalg.norm(q/r,axis=1)+1e-9
    return k*(k-1)/k2
def cap(P,a,b,r0,r1):
    a=np.array(a,float);b=np.array(b,float);ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(P-a-t[:,None]*ab,axis=1)-(r0+(r1-r0)*t)
def box(P,c,h,r=.02):
    q=np.abs(P-c)-np.array(h)+r
    return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def noise(P,f,seed=0):
    a=np.array([[1.7,9.2,3.1],[8.3,2.8,6.1],[4.1,5.7,1.3]])+seed
    s=0
    for i,m in enumerate(a):
        q=P*f*(1+.37*i)
        s=s+np.sin(q[:,0]*m[0]*.31+q[:,1]*1.3+m[1])*np.sin(q[:,1]*m[2]*.27+q[:,2]*1.1+m[0])*np.sin(q[:,2]*m[1]*.21+q[:,0]*.9+m[2])
    return s/2
def skirt(P,y0,y1,r0,r1,dz=.86,folds=11,amp=.02,th=None,seed=0,open_front=0):
    """flared cloth from y0 (top) down to y1"""
    t=np.clip((y0-P[:,1])/(y0-y1),0,1.0);ang=np.arctan2(P[:,0],P[:,2])
    r=r0+(r1-r0)*(t**1.15)
    f=np.sin(ang*folds+2.2*np.sin(ang*2+seed)+t*1.3)*amp*t**1.2+np.sin(ang*folds*.5+seed*2+t*2)*amp*.8*t
    q=np.sqrt(P[:,0]**2+(P[:,2]/dz)**2);d=(q-r-f)*.8
    if th:d=np.maximum(d,-(d+th))
    d=smax(d,P[:,1]-y0-.02,.03);d=smax(d,y1-P[:,1]+.010*np.sin(ang*3),.02)
    if open_front:
        w=open_front*(.35+.65*t)
        d=smax(d,-(np.where(P[:,2]>0,np.abs(P[:,0])-w,1)),.012)
    return d
J=dict(hips=(0,.80,0),chest=(0,1.02,0),head=(0,1.26,.0),
 armL=(.165,1.185,0),handL=(.335,.985,.02),armR=(-.165,1.185,0),handR=(-.335,.985,.02),
 legL=(.085,.78,0),footL=(.095,.42,.012),legR=(-.085,.78,0),footR=(-.095,.42,.012))
B=list(J);BI={b:i for i,b in enumerate(B)}
SEG=dict(hips=((0,.74,0),(0,.92,0),.13),chest=((0,1.0,0),(0,1.17,0),.13),head=((0,1.36,0),(0,1.46,0),.14),
 armL=((.165,1.185,0),(.335,.985,.02),.05),handL=((.335,.985,.02),(.47,.79,.07),.05),
 legL=((.085,.78,0),(.095,.42,.012),.06),footL=((.095,.42,.012),(.10,.05,.03),.06))
for k in ('armL','handL','legL','footL'):
    a,b,r=SEG[k];SEG[k[:-1]+'R']=((-a[0],a[1],a[2]),(-b[0],b[1],b[2]),r)
def hx(h):return [((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255]
def mirror(P):
    Q=P.copy();Q[:,0]=np.abs(Q[:,0]);return Q
def build(name,o):
    g=o.get('girth',1);long=o.get('robe',0);hood=o.get('hood',0);H=o.get('hs',1.0)
    C={k:hx(v) for k,v in o['col'].items()}
    hc=np.array([0,1.43,.0]) # head centre
    def parts(P):
        Q=mirror(P);out=[]
        def add(d,mat,col,k=.0,bone=None):out.append((d,mat,col,k,bone))
        # head
        S=(Q-hc)/H+hc
        head=ell(S,hc+[0,.018,-.008],[.108,.128,.122])
        head=smin(head,ell(S,hc+[0,-.058,.026],[.078,.074,.084]),.05)
        head=smin(head,ell(S,hc+[.046,-.036,.07],[.034,.03,.03]),.03)       # cheek
        head=smax(head,-ell(S,hc+[.044,.006,.124],[.027,.017,.022]),.022)    # eye socket
        head=smin(head,ell(S,hc+[.043,.004,.094],[.0225,.017,.018]),.006)   # lid
        head=smin(head,cap(S,hc+[0,.012,.112],hc+[0,-.026,.132],.0095,.0145),.018)  # nose
        head=smin(head,ell(S,hc+[.03,.034,.108],[.03,.008,.012]),.014)       # brow
        head=smin(head,ell(S,hc+[0,-.062,.107],[.021,.0065,.01]),.010)       # lips
        head=smin(head,ell(S,hc+[0,-.1,.076],[.026,.02,.022]),.03)           # chin
        head=smin(head,ell(S,hc+[.112,-.01,-.006],[.014,.03,.02]),.01)       # ear
        head=smin(head,cap(P,(0,1.24,-.005),(0,1.36,0),.046,.043),.03)
        add(head*.95,0,C['skin'])
        hs=o.get('hair')
        if hs and not hood:
            h=ell(S,hc+[0,.034,-.02],[.122,.13,.134])
            h=h+(.018 if o.get('kerchief') or o.get('hat') else 0);h=smax(h,(S[:,2]-(hc[2]+.034)-(S[:,1]-hc[1])*.88+.006*np.sin(S[:,0]*95+S[:,1]*30))*.72,.012)
            st=np.sin(np.arctan2(S[:,0],S[:,2]+.02)*17+S[:,1]*24)*.0035;h=h+st
            if hs=='bob':
                q=smax(ell(S,hc+[0,-.02,-.03],[.132,.15,.118]),hc[1]-.125-S[:,1],.02)
                q=smax(q,(S[:,2]-hc[2]-.035),.02);h=smin(h,q+st,.02)
                if not o.get('kerchief'):h=smin(h,ell(S,hc+[.058,.075,.075],[.062,.034,.05])+st,.02)
            if hs=='bun':h=smin(h,ell(S,hc+[0,.10,-.12],[.052,.05,.05])+st,.02)
            if hs=='buns':
                h=smin(h,ell(S,hc+[.092,.1,-.03],[.044,.044,.044])+st,.014);h=smin(h,ell(S,hc+[.040,.082,.052],[.062,.030,.050])+st,.045)
            if hs=='mess' and not o.get('hat'):
                h=h+noise(S,46,2)*.010;h=smin(h,ell(S,hc+[.03,.092,.082],[.082,.032,.05])+noise(S,60,5)*.012,.02)
            if hs=='long':
                q=smax(cap(S,hc+[.05,0,-.06],hc+[.075,-.27,-.07],.085,.04)+st,S[:,2]-hc[2]-.02,.02);h=smin(h,q,.03)
            add(h*.8,4,C['hair'])
        if o.get('beard'):
            b=ell(S,hc+[0,-.115,.068],[.082,.1*o['beard'],.058])+np.sin(S[:,0]*170)*.003+noise(S,60,3)*.006
            b=smin(b,ell(S,hc+[.03,-.045,.112],[.034,.011,.014]),.012)
            b=smax(b,-ell(S,hc+[0,-.066,.125],[.026,.008,.03]),.008);add(b*.8,4,C['hair'])
        if hood:
            # a fringe that has been cut with kitchen scissors
            fr=ell(S,hc+[0,.040,-.006],[.1165,.112,.1235]);line=hc[1]+.066+.018*np.cos(S[:,0]*34+.6)+.013*np.abs(np.sin(S[:,0]*78+1.1))-.55*np.abs(S[:,0]+.012)**1.15
            fr=smax(fr,line-S[:,1],.010);fr=smax(fr,-S[:,2]+.0,.02)+np.sin(S[:,0]*210+S[:,1]*40)*.0016
            sd=ell(S,hc+[.100,-.005,.030],[.018,.062,.034])+np.sin(S[:,2]*200)*.0015;add(smin(fr,sd,.02)*.8,4,C['hair'])
            a=ell(S,hc+[0,.012,-.030],[.158,.176,.172]);a=smin(a,cap(S,hc+[0,.085,-.08],hc+[0,-.055,-.215],.118,.062),.09);a=smin(a,cap(S,hc+[0,-.05,-.10],hc+[0,-.20,-.13],.125,.12),.06)
            a=a+(.0085*np.sin(S[:,1]*31+np.abs(S[:,0])*26-S[:,2]*14)+.006*np.sin(S[:,1]*17-S[:,2]*33))*np.clip(.35-S[:,2]*5,0,1)*np.clip((1.56-S[:,1])*5,0.15,1)
            i=ell(S,hc+[0,.004,-.022],[.137,.156,.142]);a=smax(a,-i,.016)
            op=ell(S,hc+[0,-.020,.19],[.110,.158,.150]);a=smax(a,-op,.006)
            rim=np.abs(np.linalg.norm((S-(hc+[0,-.020,.19]))/np.array([.112,.160,.155]),axis=1)-1)*.11
            rim=np.sqrt(rim**2+np.clip(np.abs(ell(S,hc+[0,.018,-.026],[.160,.176,.166])),0,1)**2)-.0145
            a=smax(a,1.215-S[:,1],.02);a=smin(a,smax(rim,1.24-S[:,1],.01),.008)
            add(a*.85,1,C['hood'])
            t=np.clip((1.275-P[:,1])/.235,0,1);an=np.arctan2(P[:,0],P[:,2]);rr=np.sqrt((P[:,0]/1.18)**2+(P[:,2]/.92)**2);R=.105+.128*t**.62+.010*np.sin(an*9+1.5*np.sin(an*2))*t+.006*np.sin(an*5+t*4)*t
            mt=np.abs(rr-R)-.0085;mt=smax(mt,P[:,1]-1.275,.012);mt=smax(mt,1.045+.02*np.cos(an*2)-P[:,1],.008);add(mt*.8,1,C['hood'])
            tr=np.sqrt((rr-R-.004)**2+(P[:,1]-(1.056+.02*np.cos(an*2)))**2)-.0115;add(tr*.8,5,C['metal'])
        # torso
        t=smin(ell(P,[0,1.06,0],[.165*g,.17,.112*g]),ell(P,[0,.90,.0],[.142*g,.15,.108*g]),.09)
        t=smin(t,cap(Q,(.0,1.19,-.008),(.152,1.185,-.004),.06,.056),.05)
        t=t+noise(P,17,1)*.005
        # arms
        a=cap(Q,(.165,1.18,0),(.335,.985,.02),.057*g**.5,.05);fore=cap(Q,(.335,.985,.02),(.445,.83,.06),.05,.052+o.get('sleeve',0))
        fold=.0055*np.sin((Q[:,0]*.7-Q[:,1]*.7)*46+Q[:,2]*18)
        arm=smin(a,fore,.03)+fold
        cloth=smin(t,arm,.045)
        y1=o.get('hem',.62);r1=o.get('flare',.24)*g
        sk=skirt(P,1.0,y1,.125*g,r1,folds=o.get('folds',9),amp=.021 if long else .014,seed=o.get('seed',1))
        cloth=smin(cloth,sk,.05);add(cloth*.9,1,C['coat'])
        if o.get('under'):
            add(skirt(P,.98,o['under'],.10*g,r1*.9,folds=12,amp=.015,seed=5)*.9,2,C['under'])
        # collar, belt
        if o.get('cowl',1):
            c=ell(P,[0,1.235,.004],[.138,.062,.118])+.007*np.sin(np.arctan2(P[:,0],P[:,2])*3+P[:,1]*75);add(c*.8,2,C['accent'])
        if o.get('belt',1):
            r=np.sqrt(P[:,0]**2+(P[:,2]/.8)**2);bl=np.maximum(np.abs(r-.153*g)-.020,np.abs(P[:,1]-.905)-.022);add(bl*.8,3,C['leather'])
            add(box(P,[0,.905,.136*g],[.026,.03,.012],.008),5,C['metal'])
        if o.get('apron'):
            ap=skirt(P,1.13,.52,.128*g,r1*1.03,folds=5,amp=.012,seed=3)-.012;ap=smax(ap,np.abs(P[:,0])-(.115+.05*np.clip(1-P[:,1],0,1)),.02);ap=np.maximum(ap,-P[:,2]+.03);add(ap*.85,2,C['accent'])
        # hands
        h=ell(Q,[.468,.792,.078],[.029,.043,.034]);
        for k in range(4):h=smin(h,cap(Q,(.474+.004*k,.765,.054+.016*k),(.482,.722-.004*(k in(1,2)),.066+.015*k),.0098,.0082),.007)
        h=smin(h,cap(Q,(.452,.79,.105),(.446,.752,.126),.0115,.009),.012)
        h=smin(h,cap(Q,(.43,.85,.055),(.462,.80,.075),.026,.026),.02);add(h,0,C['skin'])
        cu=cap(Q,(.432,.848,.056),(.447,.827,.061),.053+o.get('sleeve',0),.057+o.get('sleeve',0));add(cu,2,C['accent'])
        # legs
        if y1>.3:
            l=smin(cap(Q,(.085,.78,0),(.095,.42,.012),.084,.06),cap(Q,(.095,.42,.012),(.10,.2,.0),.058,.05),.03)+.004*np.sin(Q[:,1]*60+Q[:,0]*30)
            if o.get('shorts'):
                sh=smax(cap(Q,(.085,.78,0),(.098,.36,.012),.10,.098),.40-Q[:,1],.012)+.005*np.sin(np.arctan2(Q[:,0]-.09,Q[:,2])*6);add(sh*.9,3,C['leg']);add(l,2,C['sock'])
            else:add(l,3,C['leg'])
        bt=smin(cap(Q,(.1,.30,-.002),(.102,.10,-.004),.066,.056),ell(Q,[.105,.05,.052],[.052,.05,.105]),.045)
        bt=smax(bt,-Q[:,1]+.002,.01);bt=smin(bt,ell(Q,[.1,.292,-.002],[.076,.026,.076]),.012);bt=bt+.003*np.sin(Q[:,1]*90)*np.clip((.2-Q[:,1])*-9,0,1)
        add(bt,3,C['boot']);add(smax(ell(Q,[.105,.018,.048],[.057,.022,.112]),-Q[:,1],.004),3,[c*.45 for c in C['boot']])
        if o.get('bag'):
            bg=box(P,[-.215,.80,.045],[.038,.078,.098],.028);add(bg,3,C['bag']);add(box(P,[-.245,.825,.045],[.020,.058,.102],.018),3,[c*.8 for c in C['bag']])
            add(box(P,[-.268,.79,.045],[.006,.016,.012],.004),5,C['metal'])
            n=np.array([.62,.78,0]);sd=np.abs((P-[0,1.05,0])@np.array([.80,-.60,0]))-.016
            add(smax(smax(np.abs(t)-.014,sd,.004),P[:,1]*0-1,.001),3,[c*.8 for c in C['bag']])
        if o.get('hat'):
            hy=hc[1]+.075;rr=np.sqrt(S[:,0]**2+(S[:,2]+.01)**2);add(np.maximum(rr-.21-.01*np.sin(np.arctan2(S[:,0],S[:,2])*3),np.abs(S[:,1]-hy+.13*(rr/.21)**2*.25)-.009)*.7,1,C['hat']);add(ell(S,[0,hy+.045,-.01],[.118,.085,.122]),1,C['hat'])
        if o.get('kerchief'):
            k=ell(S,hc+[0,.034,-.022],[.130,.137,.143]);k=smax(k,(S[:,2]-(hc[2]+.020)-(S[:,1]-hc[1])*.92)*.74,.010);k=smin(k,cap(S,hc+[0,-.06,-.12],hc+[.03,-.17,-.15],.04,.02),.04);k=k+.004*np.sin(S[:,1]*60+S[:,2]*30);add(k*.85,2,C['accent'])
        return out
    def total(P):
        r=None
        for d,m,c,k,b in parts(P):r=d if r is None else np.minimum(r,d)
        return r
    v=.0075 if not o.get('fine') else .006
    lo=np.array([-.56,-.01,-.36]);hi=np.array([.56,1.80,.36]);n=np.ceil((hi-lo)/v).astype(int)
    xs=[lo[i]+v*np.arange(n[i]) for i in range(3)]
    vol=np.empty(n,np.float32)
    for i0 in range(0,n[0],16):
        X=np.stack(np.meshgrid(xs[0][i0:i0+16],xs[1],xs[2],indexing='ij'),-1).reshape(-1,3);vol[i0:i0+16]=total(X).reshape(-1,n[1],n[2])
    V,F,_,_=measure.marching_cubes(vol,0,spacing=(v,v,v));V=V+lo
    # decimate, protecting the face and hands
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me=bpy.data.meshes.new('a');me.from_pydata(V.tolist(),[],F.tolist());ob=bpy.data.objects.new('a',me);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
    vg=ob.vertex_groups.new(name='g');face=np.where((V[:,1]>1.29)&(V[:,2]>.03)&(np.abs(V[:,0])<.12))[0];vg.add(np.arange(len(V)).tolist(),.8,'REPLACE')
    ps0=parts(V);id0=np.stack([q[0] for q in ps0],1).argmin(1);key=np.array([hash((q[1],tuple(q[2])))%100003 for q in ps0])[id0];mx=np.ptp(key[F],axis=1)>0;edge=np.unique(F[mx]);vg.add(edge.tolist(),.25,'REPLACE');hedge=edge[V[edge,1]>1.12];vg.add(hedge.tolist(),.04,'REPLACE');vg.add(face.tolist(),.10,'REPLACE')
    m=ob.modifiers.new('d','DECIMATE');m.ratio=o.get('tris',9000)/len(F);m.vertex_group='g';m.vertex_group_factor=1.0;m.use_collapse_triangulate=True
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V=np.array([v.co[:] for v in ev.vertices],np.float32);F=np.array([p.vertices[:] for p in ev.polygons],np.int64)
    # snap to surface, normals and occlusion from the field
    e=.007;f=lambda P:total(P)
    def grad(P):
        G=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],1);return G/(np.linalg.norm(G,axis=1,keepdims=True)+1e-9)
    N=grad(V);V=V-N*np.clip(f(V),-.003,.003)[:,None];N=grad(V)
    # cut the triangles exactly where one material ends and the next begins
    D=np.stack([q[0] for q in parts(V-N*.0008)],1);idx=D.argmin(1);kk=[(q[1],tuple(q[2])) for q in ps0];mk=np.array([kk.index(q) for q in kk]);T=mk[idx][F];ne=np.stack([T[:,0]!=T[:,1],T[:,1]!=T[:,2],T[:,2]!=T[:,0]],1);two=ne.sum(1)==2
    keep=F[~two].tolist();nv=[];ni=[];memo={};n0=len(V)
    def mid(p,q): # the point between p and q where p's material stops; two copies, one for each side
        k=(p,q) if p<q else (q,p)
        if k not in memo:
            a,b=k;ia,ib=idx[a],idx[b];fa=D[a,ia]-D[a,ib];fb=D[b,ia]-D[b,ib];t=float(np.clip(fa/(fa-fb-1e-12),.06,.94));memo[k]=n0+len(nv);x=V[a]+(V[b]-V[a])*t;nv.extend([x,x]);ni.extend([ia,ib])
        m=memo[k];return (m,m+1) if p==k[0] else (m+1,m)
    for tri,df in zip(F[two],ne[two]):
        a,b,c=[(tri[2],tri[0],tri[1]),(tri[0],tri[1],tri[2]),(tri[1],tri[2],tri[0])][int(np.where(~df)[0][0])] # a stands alone against b,c
        p1,q1=mid(a,b);p2,q2=mid(a,c);keep+=[[a,p1,p2],[q1,b,c],[q1,c,q2]]
    V=np.concatenate([V,np.array(nv,np.float32).reshape(-1,3)]);F=np.array(keep,np.int64);IDX=np.concatenate([idx,np.array(ni,int)]);N=grad(V);V=V-N*np.clip(f(V),-.003,.003)[:,None];N=grad(V)
    ao=np.ones(len(V))
    for s,w in ((.02,.9),(.05,.8),(.10,.6)):ao*=np.clip(1-w*(1-np.clip(f(V+N*s)/s,0,1)),.15,1)
    ps=parts(V-N*.0008);D=np.stack([p[0] for p in ps],1);idx=IDX
    col=np.array([p[2] for p in ps])[idx];mat=np.array([p[1] for p in ps])[idx]
    col=col*(.93+.10*noise(V,30,4)[:,None])
    # skin
    W=np.zeros((len(V),len(B)))
    for b,(a,c,r) in SEG.items():
        d=np.maximum(cap(V,a,c,0,0),0)
        if b[-1] in 'LR':
            side=V[:,0]*(1 if b[-1]=='L' else -1);d=d+np.where(side<-.005,9,0)
        if b[:3] in('arm','han'):
            d=d+np.clip((.13-np.abs(V[:,0]))*3,0,1)
        W[:,BI[b]]=1/(d+.012)**(5 if b!='head' else 5)
    robe=(V[:,1]<.93)&(mat!=0)&(np.abs(V[:,0])<.225+.20*np.clip(.93-V[:,1],0,1))&(V[:,1]>.0)
    isrobe=robe&np.isin(idx,[i for i,p in enumerate(ps) if p[1] in(1,2)])&(V[:,1]>y0hem(o)-.05)
    for b in('armL','handL','armR','handR'):W[isrobe&(V[:,1]<.86),BI[b]]=0
    if isrobe.any():
        t=np.clip((.88-V[isrobe,1])/.5,0,1);L=np.clip(.5+V[isrobe,0]/.16,0,1);w=np.zeros((isrobe.sum(),len(B)));k=.62*t if not long else .42*t
        w[:,BI['hips']]=1-k;w[:,BI['legL']]=k*L;w[:,BI['legR']]=k*(1-L);W[isrobe]=w
    hd=V[:,1]>1.285;W[hd]=0;W[hd,BI['head']]=1
    nk=(V[:,1]>1.22)&~hd&(np.abs(V[:,0])<.14);t=(V[nk,1]-1.22)/.065;W[nk]=0;W[nk,BI['head']]=t;W[nk,BI['chest']]=1-t
    if o.get('bag'):
        bag=(V[:,0]<-.17)&(V[:,1]<.91)&(V[:,1]>.68)&(np.abs(V[:,2]-.045)<.12)&(mat==3);W[bag]=0;W[bag,BI['hips']]=1
    if hood_like(o):
        mi=[i for i,p in enumerate(ps) if (p[1]==1 and list(p[2])==hx(o['col'].get('hood',o['col']['coat'])))or p[1]==5]
        mt=np.isin(idx,mi)&(V[:,1]>1.0)&(V[:,1]<1.29)&(np.abs(V[:,0])<.30)
        for b in('armL','handL','armR','handR'):W[mt,BI[b]]*=.22
    far=np.abs(V[:,0])>.37
    for b in B:
        if b[:3] not in('arm','han'):W[far,BI[b]]=0
    W/=W.sum(1,keepdims=True);m2=(W[n0::2]+W[n0+1::2])/2;W[n0::2]=m2;W[n0+1::2]=m2;o4=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,o4,1);w4/=w4.sum(1,keepdims=True)
    # face projection
    S=(V-hc)/H;uv=np.stack([.5+S[:,0]/.24,.5+(S[:,1]-.0)/.28],1);fm=(mat==0)&(S[:,2]>.045)&(V[:,1]>1.27)&(N[:,2]>.05);uv[~fm]=-1
    print('PERSON',name,len(V),len(F),flush=True)
    return dict(name=name,V=V,N=N,C=np.c_[col.clip(0,1)**(1),ao],M=mat,UV=uv,SI=o4,SW=w4,F=F)
def hood_like(o):return bool(o.get('hood'))
def y0hem(o):return o.get('hem',.62)
sk=[0xc98f6b,0xa56a47,0x8a5535,0xd8a582]
cast=dict(
 tavi=dict(hood=1,hair='none',shorts=1,bag=1,hem=.66,flare=.205,cowl=1,fine=1,tris=26000,seed=2,col=dict(skin=0xb87a54,hair=0x2a1a16,hood=0xe9dcc3,coat=0xe2d3b6,accent=0x14707a,leather=0x5b341f,metal=0xd09a45,leg=0x4c3a35,sock=0x8f7f6c,boot=0x54321f,bag=0x7b4a2a)),
 iri=dict(hair='buns',hem=.36,flare=.245,robe=1,folds=10,cowl=0,belt=1,fine=1,tris=24000,seed=4,hs=1.06,col=dict(skin=0xb87a54,hair=0x2a1a16,coat=0xe8b04a,accent=0xf3e4c4,leather=0x14707a,metal=0xe2b25a,leg=0x6a5848,boot=0x54321f)),
 nima=dict(kerchief=1,hair='bob',apron=1,hem=.16,flare=.29,robe=1,cowl=0,tris=17000,col=dict(skin=0x9a6240,hair=0x1c1310,coat=0x2f6a74,accent=0xd8772c,leather=0x5b341f,metal=0xd09a45,leg=0x3a2c2a,boot=0x3b2418)),
 orin=dict(girth=1.3,beard=1.25,hair='mess',apron=1,hem=.52,flare=.24,cowl=0,tris=17000,seed=6,col=dict(skin=0x8d5838,hair=0x6d6660,coat=0x6b4a38,accent=0x3b2a22,leather=0x2f1f17,metal=0xc98a3c,leg=0x2f2a2d,boot=0x291a13)),
 ama=dict(hair='bun',hem=.05,flare=.30,robe=1,folds=14,sleeve=.03,cowl=1,belt=0,tris=17000,seed=8,col=dict(skin=0x7a4a31,hair=0xd9d4cb,coat=0x2c4d63,accent=0xe6dcc6,leather=0x5b341f,metal=0xd09a45,leg=0x3a2c2a,boot=0x3b2418)),
 elder=dict(hat=1,beard=1.0,hair='mess',hem=.30,flare=.26,robe=1,girth=1.05,cowl=1,tris=16000,seed=3,col=dict(skin=0xb98563,hair=0xcfc8bd,hat=0x8b6b3e,coat=0x5b5f46,accent=0xa84a2c,leather=0x4b2c1b,metal=0xc0903f,leg=0x3f3a36,boot=0x38241a)),
 toll=dict(hair='mess',beard=.72,hem=.05,flare=.27,robe=1,folds=16,girth=.98,cowl=1,sleeve=.034,belt=1,tris=17000,seed=9,col=dict(skin=0xa87f66,hair=0xb9b4ae,coat=0x5c1826,accent=0x2b2430,leather=0x2a1a14,metal=0xd8a24a,leg=0x2f2a2d,boot=0x1d1310)),
 woman=dict(hair='long',hem=.12,flare=.28,robe=1,cowl=1,sleeve=.018,tris=17000,seed=11,col=dict(skin=0xc48d6a,hair=0x55301c,coat=0x7c2f3f,accent=0xe2b46a,leather=0x4b2c1b,metal=0xd09a45,leg=0x3f3a36,boot=0x38241a)),
 youth=dict(hair='mess',hem=.64,flare=.21,shorts=0,cowl=1,tris=16000,seed=13,col=dict(skin=0xa56a47,hair=0x21140f,coat=0x3f6b4a,accent=0xe0c07a,leather=0x4b2c1b,metal=0xd09a45,leg=0x3d3b46,boot=0x3d2719)))
if __name__=='__main__':
    # people.py NAME...  sculpts;  people.py pack  writes the file the game loads
    import pickle,os
    os.makedirs('out',exist_ok=True)
    if sys.argv[1:]!=['pack']:
        for k in sys.argv[1:] or list(cast):pickle.dump(build(k,cast[k]),open(f'out/{k}.pkl','wb'))
        sys.exit()
    res=[pickle.load(open(f'out/{k}.pkl','rb')) for k in cast]
    blob=b'';head={'bones':B,'joints':[J[b] for b in B],'people':{}}
    def put(a):
        global blob
        blob+=b'\0'*((4-len(blob)%4)%4);s=len(blob);blob+=a.tobytes();return s
    for r in res:
        n=len(r['V']);e={'n':n,'i':r['F'].size}
        e['pos']=put(r['V'].astype('<f4'));e['nor']=put(np.c_[(r['N']*127).round(),np.zeros(n)].astype('i1'))
        e['col']=put((r['C']*255).round().astype('u1'));e['ext']=put(np.c_[r['M'],np.zeros((n,3))].astype('u1'))
        e['uv']=put(r['UV'].astype('<f4'));e['si']=put(r['SI'].astype('u1'));w=(r['SW']*255).round().astype(int);w[:,0]+=255-w.sum(1);e['sw']=put(w.astype('u1'));e['idx']=put(r['F'].astype('<u2'))
        head['people'][r['name']]=e
    open('out/people.bin','wb').write(blob);json.dump(head,open('out/people.json','w'));print(len(blob))
