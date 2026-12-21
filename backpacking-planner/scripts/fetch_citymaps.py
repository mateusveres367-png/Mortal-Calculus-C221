"""Compact offline street maps per city (water, parks, main roads, rail) from Overture Maps -> <out>/<city>.json"""
import json,os,sys,math,concurrent.futures as cf,pyarrow.fs as fs,pyarrow.dataset as ds,shapely
OUT=sys.argv[1]; REL='2026-12-16.0'; os.makedirs(OUT,exist_ok=True)
C=json.load(open(os.path.join(os.path.dirname(__file__),'cities.json')))
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
D=lambda t,y:ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={t}/type={y}/',filesystem=s3,format='parquet')
W,L,U,S=D('base','water'),D('base','land'),D('base','land_use'),D('transportation','segment'); f=ds.field
def enc(g,tol,minlen):
    g=shapely.simplify(g,tol); out=[]
    for p in shapely.get_parts(g):
        if p.geom_type=='Polygon': rings=[p.exterior]
        elif p.geom_type=='LineString': rings=[p]
        else: continue
        for r in rings:
            if r.length<minlen: continue
            a=[]; px=py=0
            for x,y in r.coords:
                x,y=round(x*1e4),round(y*1e4)
                if a and x==px and y==py: continue
                a+=[x-px,y-py]; px,py=x,y
            if len(a)>=4: out.append(a)
    return out
def one(k):
    p=f'{OUT}/{k}.json'
    if os.path.exists(p): return k,os.path.getsize(p)
    la,lo=C[k]; r=.045; w=r/math.cos(math.radians(la)); box=shapely.box(lo-w,la-r,lo+w,la+r)
    F=(f('bbox','xmin')<lo+w)&(f('bbox','xmax')>lo-w)&(f('bbox','ymin')<la+r)&(f('bbox','ymax')>la-r)
    def q(d,extra,cols): 
        t=d.to_table(filter=F&extra,columns=['geometry']+cols); g=shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); return shapely.intersection(shapely.make_valid(g),box),[t[c].to_pylist() for c in cols]
    o={'w':[],'r':[],'p':[],'m':[],'s':[],'t':[]}
    g,(st,)=q(W,f('subtype')!='physical',['subtype'])
    for x in g:
        for y in shapely.get_parts(x):
            if y.geom_type=='Polygon': o['w']+=enc(y,5e-5,.003)
            elif y.geom_type=='LineString': o['r']+=enc(y,8e-5,.01)
    g,(st,)=q(U,f('subtype').isin(['park','recreation','protected','cemetery','horticulture']),['subtype'])
    for x in g: o['p']+=enc(x,8e-5,.004)
    g,(cl,)=q(S,f('class').isin(['motorway','trunk','primary','secondary','tertiary','standard_gauge']),['class'])
    B={'motorway':'m','trunk':'m','primary':'m','secondary':'s','tertiary':'s','standard_gauge':'t'}
    by={}
    for x,c in zip(g,cl): by.setdefault(B[c],[]).append(x)
    for c,gs in by.items():
        parts=[q for x in gs for q in shapely.get_parts(x) if q.geom_type=='LineString']
        o[c]+=enc(shapely.line_merge(shapely.multilinestrings(parts)),7e-5,.0012)
    json.dump({'b':[round(lo-w,4),round(la-r,4),round(lo+w,4),round(la+r,4)],**o},open(p,'w'),separators=(',',':'))
    return k,os.path.getsize(p)
with cf.ThreadPoolExecutor(5) as ex:
    futs={ex.submit(one,k):k for k in C}
    for u in cf.as_completed(futs):
        try: print(*u.result(),flush=True)
        except Exception as e: print('ERR',futs[u],repr(e)[:200],flush=True)
