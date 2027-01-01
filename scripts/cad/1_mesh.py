"""
Step 1 of 3. Reads a STEP assembly and writes one mesh per distinct part, with its names and places.

    python3 -I scripts/cad/1_mesh.py machine.step work/

Needs: pip install cadquery-ocp numpy. Only run it on files you trust or have checked.
"""
import sys,json,time
import numpy as np
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString as X
from OCP.XCAFApp import XCAFApp_Application
from OCP.XCAFDoc import XCAFDoc_DocumentTool as T, XCAFDoc_ShapeTool as S
from OCP.TDataStd import TDataStd_Name
from OCP.TDF import TDF_Label
from OCP.collections import Sequence_TDF_Label as TDF_LabelSequence
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
t=time.time()
app=XCAFApp_Application.GetApplication_s(); doc=TDocStd_Document(X("x")); app.NewDocument(X("MDTV-XCAF"),doc)
r=STEPCAFControl_Reader(); r.SetNameMode(True); r.SetColorMode(True)
print(r.ReadFile(sys.argv[1]),time.time()-t,flush=True); r.Transfer(doc); print('transfer',time.time()-t,flush=True)
st=T.ShapeTool_s(doc.Main())
def name(l):
    n=TDataStd_Name()
    return n.Get().ToExtString() if l.FindAttribute(TDataStd_Name.GetID_s(),n) else ''
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
from OCP.TopoDS import TopoDS
from OCP.BRep import BRep_Tool
from OCP.TopLoc import TopLoc_Location
from OCP.XCAFDoc import XCAFDoc_ColorType as CT
from OCP.Quantity import Quantity_Color
ct=T.ColorTool_s(doc.Main())
def colour(shape,label):
    c=Quantity_Color()
    for k in (CT.XCAFDoc_ColorSurf,CT.XCAFDoc_ColorGen):
        if ct.GetColor(shape,k,c): return [c.Red(),c.Green(),c.Blue()]
    for k in (CT.XCAFDoc_ColorSurf,CT.XCAFDoc_ColorGen):
        if ct.GetColor_s(label,k,c): return [c.Red(),c.Green(),c.Blue()]
def trsf(loc):
    t=loc.Transformation(); return [[t.Value(r,c) for c in range(1,5)] for r in range(1,4)]
protos={}; insts=[]; P=[];N=[];I=[];C=[]; nv=0; ni=0
def mesh(s):
    global nv,ni
    key=s.Tag()
    if key in protos: return key
    sh=S.GetShape_s(s)
    bb=Bnd_Box(); BRepBndLib.Add_s(sh,bb); 
    a=bb.Get(); 
    try: size=max(a.Xmax-a.Xmin,a.Ymax-a.Ymin,a.Zmax-a.Zmin)
    except AttributeError: size=max(a[3]-a[0],a[4]-a[1],a[5]-a[2])
    BRepMesh_IncrementalMesh(sh,max(0.06,min(0.5,size*0.004)),False,0.42,True)
    base=colour(sh,s); v0,i0=nv,ni; tri=0
    e=TopExp_Explorer(sh,TopAbs_FACE)
    while e.More():
        try: f=TopoDS.Face_s(e.Current())
        except AttributeError: f=TopoDS.Face(e.Current())
        loc=TopLoc_Location(); t=BRep_Tool.Triangulation_s(f,loc)
        if t is not None:
            M=np.array(trsf(loc)); n=t.NbNodes()
            p=np.array([[q.X(),q.Y(),q.Z()] for q in (t.Node(i) for i in range(1,n+1))]); p=p@M[:,:3].T+M[:,3]
            idx=np.array([t.Triangle(i).Get() for i in range(1,t.NbTriangles()+1)])-1
            if f.Orientation()==TopAbs_REVERSED: idx=idx[:,::-1]
            fn=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]]); vn=np.zeros_like(p)
            for k in range(3): np.add.at(vn,idx[:,k],fn)
            vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12)
            col=colour(f,s) or base or [-1,-1,-1]
            P.append(p);N.append(vn);I.append(idx+nv-v0);C.append(np.tile(col,(n,1))); nv+=n; ni+=idx.size; tri+=len(idx)
        e.Next()
    protos[key]=dict(name=name(s),v=[v0,nv],i=[i0,ni],tri=tri,size=size,colour=base)
    return key
def mul(A,B):
    a=np.vstack([A,[0,0,0,1]]); b=np.vstack([B,[0,0,0,1]]); return (a@b)[:3]
def walk(l,M,path):
    ref=TDF_Label(); s=l
    if S.IsReference_s(l): S.GetReferredShape_s(l,ref); s=ref
    M=mul(M,np.array(trsf(S.GetLocation_s(l))))
    n=name(l) or name(s)
    kids=TDF_LabelSequence(); S.GetComponents_s(s,kids)
    if kids.Length()==0: insts.append(dict(proto=mesh(s),name=n,path=path,m=[round(float(x),5) for x in np.asarray(M).ravel()]))
    for i in range(1,kids.Length()+1): walk(kids.Value(i),M,path+[n])
free=TDF_LabelSequence(); st.GetFreeShapes(free)
for i in range(1,free.Length()+1): walk(free.Value(i),np.eye(4)[:3],[])
np.savez(sys.argv[2]+'/mesh.npz',P=np.vstack(P).astype('f4'),N=np.vstack(N).astype('f4'),I=np.vstack(I).astype('u4'),C=np.vstack(C).astype('f4'))
json.dump(dict(protos=protos,insts=insts),open(sys.argv[2]+'/parts.json','w'))
print('done',time.time()-t,len(protos),len(insts),ni//3 if 0 else sum(p['tri'] for p in protos.values()),sum(protos[i['proto']]['tri'] for i in insts),flush=True)
