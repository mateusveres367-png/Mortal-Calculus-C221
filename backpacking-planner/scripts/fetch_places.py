"""Pull real places (hostels, markets, bakeries, supermarkets, sights) from Overture Maps into raw/<city>.json."""
import json,os,sys,math,concurrent.futures as cf,pyarrow.fs as fs,pyarrow.dataset as ds
OUT=sys.argv[1]; REL='2026-12-16.0'; os.makedirs(OUT,exist_ok=True)
C=json.load(open(os.path.join(os.path.dirname(__file__),'cities.json')))
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
d=ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/',filesystem=s3,format='parquet')
f=ds.field
def one(k):
    p=f'{OUT}/{k}.json'
    if os.path.exists(p): return k,'cached'
    la,lo=C[k]; r=0.11; w=r/math.cos(math.radians(la))
    T=d.to_table(filter=(f('bbox','xmin')>lo-w)&(f('bbox','xmax')<lo+w)&(f('bbox','ymin')>la-r)&(f('bbox','ymax')<la+r)&(f('confidence')>0.6),
      columns=['names','taxonomy','basic_category','confidence','websites','addresses','bbox','operating_status'])
    rows=[]
    for x in T.to_pylist():
        if x['operating_status'] in('permanently_closed','temporarily_closed'): continue
        t=x['taxonomy'] or {}
        a=(x['addresses'] or [{}])[0] or {}
        rows.append([ (x['names'] or {}).get('primary'),t.get('primary') or x['basic_category'],t.get('alternates') or [],round(x['confidence'],2),(x['websites'] or [None])[0],a.get('freeform'),round(x['bbox']['ymin'],5),round(x['bbox']['xmin'],5)])
    json.dump(rows,open(p,'w'),ensure_ascii=False)
    return k,len(rows)
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(one,C): print(*r,flush=True)
