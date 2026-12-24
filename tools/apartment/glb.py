import pickle,numpy as np,json,struct,sys,os
os.chdir(os.environ['RE_WORK']+'/apt')
G=pickle.load(open('geo2.pkl','rb'));gr={}
for g in G:gr.setdefault((g['grp'],g['room'],g['mat']),[]).append(g)
bufs=[];views=[];acc=[];meshes=[];nodes=[];mats=[];mi={};off=0
def add(a,ct,ty,tgt,mm=False):
    global off
    b=a.tobytes();b+=b'\0'*(-len(b)%4);views.append(dict(buffer=0,byteOffset=off,byteLength=len(b),target=tgt));off+=len(b);bufs.append(b)
    d=dict(bufferView=len(views)-1,componentType=ct,count=a.shape[0] if a.ndim>1 else a.size,type=ty)
    if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
    acc.append(d);return len(acc)-1
tot=0
for (grp,room,m),L in sorted(gr.items()):
    P=np.concatenate([g['P'] for g in L]).reshape(-1,3);N=np.concatenate([g['N'] for g in L]).reshape(-1,3);U=np.concatenate([g['U'] for g in L]).reshape(-1,2);lit='L2' in L[0]
    A=[P,N,U]+([np.concatenate([g['L2'] for g in L]).reshape(-1,2)] if lit else []);A=np.concatenate(A,1).astype(np.float32)
    q=np.round(A*np.array([2e4]*3+[500]*3+[2e4]*2+([1e5]*2 if lit else []))).astype(np.int64);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);V=A[ix];inv=inv.ravel().astype(np.uint32)
    I=inv.reshape(-1,3);I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])].ravel();tot+=len(I)//3
    at=dict(POSITION=add(V[:,:3].copy(),5126,'VEC3',34962,True),NORMAL=add(V[:,3:6].copy(),5126,'VEC3',34962),TEXCOORD_0=add(V[:,6:8].copy(),5126,'VEC2',34962))
    if lit:at['TEXCOORD_1']=add(V[:,8:10].copy(),5126,'VEC2',34962)
    if m not in mi:mi[m]=len(mats);mats.append(dict(name=m,pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1])))
    nm=f'{grp}|{room}|{m}';meshes.append(dict(name=nm,primitives=[dict(attributes=at,indices=add(I,5125,'SCALAR',34963),material=mi[m])]));nodes.append(dict(name=nm,mesh=len(meshes)-1))
j=dict(asset=dict(version='2.0',generator='real_estate_demo3d'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=mats,accessors=acc,bufferViews=views,buffers=[dict(byteLength=off)])
js=json.dumps(j).encode();js+=b' '*(-len(js)%4);bb=b''.join(bufs)
open('apt_raw.glb','wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bb))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bb),0x004E4942)+bb);print(len(nodes),'nodes',tot,'tris',off/1e6,'MB')
