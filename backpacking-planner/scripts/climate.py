"""Monthly climate means (2005-2024) per city from NOAA GHCN-Daily stations: tmax, tmin, rain mm, rain days."""
import json,os,sys,math,gzip,io,collections,urllib.request,concurrent.futures as cf
OUT=sys.argv[1]; B='https://noaa-ghcn-pds.s3.amazonaws.com/'
C=json.load(open(os.path.join(os.path.dirname(__file__),'cities.json')))
get=lambda u:urllib.request.urlopen(u,timeout=90).read()
inv=collections.defaultdict(dict)
for l in get(B+'ghcnd-inventory.txt').decode().splitlines():
    if l[31:35] in('TMAX','TMIN','PRCP') and int(l[36:40])<=2010 and int(l[41:45])>=2022: inv[l[:11]][l[31:35]]=(float(l[12:20]),float(l[21:30]))
names={l[:11]:(l[41:71].strip(),float(l[31:37])) for l in get(B+'ghcnd-stations.txt').decode().splitlines()}
def km(a,b,c,d):
    p=math.pi/180; return 12742*math.asin(math.sqrt(math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2))
# Maximum station altitude for cities whose nearest station is on a summit or far inland.
AT={'brasov':900,'lagos':60}
def one(k):
    la,lo=C[k]; res={}
    for need,els in (('T',('TMAX','TMIN')),('P',('PRCP',))):
        c=sorted((km(la,lo,*list(v.values())[0]),s) for s,v in inv.items() if all(e in v for e in els))[:14 if k in AT else 6]
        for dist,s in c:
            if names[s][1]>AT.get(k,1e9 if k=='zakopane' else 1000): continue
            try: raw=gzip.decompress(get(f'{B}csv.gz/by_station/{s}.csv.gz')).decode()
            except Exception: continue
            D=collections.defaultdict(list)
            for l in raw.splitlines():
                q=l.split(',')
                if len(q)>5 and q[2] in els and '2005'<=q[1][:4]<='2024' and not q[5]: D[q[2],int(q[1][4:6])].append(int(q[3])/10)
            if any(len(D[e,m])<(60 if k in('lagos','sofia') else 200) for e in els for m in range(1,13)): continue
            for e in els:
                if e=='PRCP':
                    res['rain']=[round(sum(D[e,m])/len(D[e,m])*30.4) for m in range(1,13)]
                    res['wet']=[round(sum(v>=1 for v in D[e,m])/len(D[e,m])*30.4) for m in range(1,13)]
                else: res[e.lower()]=[round(sum(D[e,m])/len(D[e,m]),1) for m in range(1,13)]
            res['st'+need]=[names[s][0].title(),round(dist),round(names[s][1])]; break
    return k,res
out={}
with cf.ThreadPoolExecutor(8) as ex:
    for k,r in ex.map(one,C): out[k]=r; print(k,r.get('stT'),r.get('tmax'),r.get('stP'),flush=True)
json.dump(out,open(OUT,'w'))
