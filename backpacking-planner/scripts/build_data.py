"""raw Overture places + climate -> src/data/generated/places.json, climate.json. Also snaps sight coordinates."""
import json,os,re,sys,math,unicodedata,glob,subprocess
S=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); G=H+'/../src/data/generated'; os.makedirs(G,exist_ok=True)
C=json.load(open(H+'/cities.json')); cur=json.load(open(S+'/cities_full.json'))
km=lambda a,b,c,d:math.hypot((a-c)*111.2,(b-d)*111.2*math.cos(math.radians(a)))
nz=lambda s:re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFKD',(s or '').lower()).encode('ascii','ignore').decode())
HI=['jugendherberge.de','stayokay','jeugdherbergen','hifrance','fuaj','yha.org.uk','hostellingscotland','danhostel','svenskaturist','swedishtourist','hihostels','oejhv','jungehotels','jugendgaestehaus','youthhostel.ch','aighostels','hostelsaig','reaj','xanascat','pousadasjuventude','youth-hostel.si','hfhs','ptsm','jufa','youth-hostel-bled','hostellinginternational','lesaubergesdejeunesse','ssm.']
YN=re.compile(r'jugendherberge|youth hostel|auberge de jeunesse|auberge jeunesse|jeugdherberg|ostello (della|per la) gioven|albergue (juvenil|joven)|alberg (de )?juven|pousada (de )?juventude|danhostel|vandrarhem|vandrerhjem|stayokay|stf |yha |^yha|hostelling scotland|schronisko mlodziezowe|jugendgastehaus|jugendgaestehaus|hi hostel|hi paris|mladinsk|omladinsk|noored|jeunesse')
BAD=re.compile(r'a&o|^ao |a o host|a o hotel|generator|st christopher|saint christopher|clink|bulldog|flying pig|hans brinker|wombat|party|selina|madhouse|kabul|carpe noctem|retox|pub crawl|\bbar\b|capsule|apartment|appart|suites?\b|zimmer|bnb|b b\b|boarding|monteur|arbeiter|workers|pracownic|kwater|closed|love|erotic|camping|dog|cat |tierp|student|rentenb')
HN=re.compile(r'hostel|ostello|albergue|alberg |backpack|guest ?house|vandr|jugend|jeunesse|youth|pousada|schronisk|gite|lodge|villa')
def load(k): return json.load(open(f'{S}/places/{k}.json'))
PICK=json.load(open(H+'/hostel_picks.json')); out={}; rep=[]
NAME={'YMCA':'YMCA Bath','Loft':'Loft HI Hostel','Safestay Hostels':'Safestay York','The Hostel':'The Hostel Zadar','Szkolne Schronisko Młodzieżowe  Agrykola':'Szkolne Schronisko Młodzieżowe Agrykola (school youth hostel)','Szkolne Schronisko Młodzieżowe przy LZN':'Szkolne Schronisko Młodzieżowe przy LZN (school youth hostel)','Luxembourg City Hostel - Auberge de Jeunesse':'Luxembourg City Youth Hostel','Hostel Cent':'Centrum Hostel Kotor','Rucksack Hotel':'Rucksackhotel Lübeck','Swiss Youth Hostel':'Lucerne Youth Hostel','Pousadas de Juventude':'Pousada de Juventude do Porto','Szkolne Schronisko Młodzieżowe':'Szkolne Schronisko Młodzieżowe (school youth hostel)','Szkolne Schronisko Mlodziezowe':'Szkolne Schronisko Młodzieżowe (school youth hostel)','Backpackers':'Backpackers Lucerne','Haraldsheim kitchen':'Oslo Haraldsheim Youth Hostel','Djh Jugendherberge München City':'DJH Jugendherberge München City','Hi Hostel Vienna Myrthengasse':'HI Hostel Vienna Myrthengasse','Auberge De Jeunesse Fourcy':'MIJE Fourcy youth hostel','Jugendgästehaus Nordufer Ug':'Jugendgästehaus Nordufer'}
def host(u):
    m=re.match(r'https?://([^/]+)',u or ''); return (m.group(1).lower().replace('www.','') if m else '')
def clean(u):
    if not u: return None
    u=u.split('?')[0].split('#')[0]
    return u if not re.search(r'facebook|instagram|google|booking\.com|wixsite|hostels247|hostelsweb|gelbeseiten|airbnb|tripadvisor',u) else None
for k,(la,lo) in C.items():
    R=load(k); hs=[]
    for n,t,alt,cf,u,ad,y,x in R:
        if not n: continue
        N=nz(n); d=km(la,lo,y,x); hu=host(u)
        yh=(any(h in hu for h in HI) or YN.search(N) or YN.search(nz(u)))
        if t not in('hostel','lodging','hotel','guest_house','accommodation','bed_and_breakfast') : continue
        if 'jungehotels' in hu or 'jufa' in hu: yh=True
        if BAD.search(N) or re.search('a&o|a&amp;o',n.lower()) or 'aohostels' in hu or 'staygenerator' in hu or 'generatorhostels' in hu or 'st-christophers' in hu: continue
        if yh and d<=14 and cf>=.75: hs.append([0,-cf,d,n,clean(u),ad,y,x])
        elif t=='hostel' and re.search(r'hostel|ostello|albergue|backpack',N) and d<=5 and cf>=.93 and clean(u): hs.append([1,-cf,d,n,clean(u),ad,y,x])
    hostels=[]
    for tag in 'yo':
        for want in PICK.get(k,{}).get(tag,[]):
            m=[r for r in R if r[0] and r[0].lower().startswith(want.lower()) and r[1] in('hostel','lodging','hotel','guest_house','campground','accommodation','bed_and_breakfast','inn','resort') and km(la,lo,r[6],r[7])<16 and not (clean(r[4]) is None and any(q[0] and q[0].lower().startswith(want.lower()) and clean(q[4]) for q in R))]
            m.sort(key=lambda r:(r[1]!='hostel',len(r[0])-r[3]))
            if not m: print('MISSING',k,want); continue
            h=m[0]; hostels.append({'n':NAME.get(h[0],'Oslo Hostel Rønningen' if h[0].startswith('Oslo Hostel R') else re.sub(r' {2,}',' ',h[0].replace('"',''))),'y':int(tag=='y'),'u':clean(h[4]),'a':h[5],'lat':h[6],'lng':h[7],'km':round(km(la,lo,h[6],h[7]),1)})
    def pick(types,n,dmax=2.5,cmin=.9,need=False):
        o=[];
        for r in sorted((r for r in R if r[1] in types and r[0] and r[3]>=cmin and km(la,lo,r[6],r[7])<=dmax and (clean(r[4]) or not need)),key=lambda r:(-(1 if clean(r[4]) else 0),km(la,lo,r[6],r[7])-r[3])):
            if any(nz(r[0]).split()[:1]==nz(q['n']).split()[:1] or km(r[6],r[7],q['lat'],q['lng'])<.05 for q in o): continue
            o.append({'n':r[0],'t':r[1],'u':clean(r[4]),'a':r[5],'lat':r[6],'lng':r[7]})
            if len(o)>=n: break
        return o
    nat={'DE':'german','NL':'dutch','BE':'belgian','FR':'french','GB':'british','DK':'danish','SE':'scandinavian','NO':'norwegian','PL':'polish','CZ':'czech','AT':'austrian','HU':'hungarian','SI':'slovenian','HR':'croatian','CH':'swiss','IT':'italian','ES':'spanish','PT':'portuguese','EE':'eastern_european','LV':'eastern_european','LT':'eastern_european','FI':'scandinavian','LU':'french','IE':'irish','IS':'scandinavian','SK':'eastern_european','RO':'romanian','BG':'bulgarian','RS':'serbo_croatian','BA':'bosnian','ME':'serbo_croatian','AL':'albanian','GR':'greek'}[cur[k]['cc']]
    food={'bakery':pick(['bakery'],4),'market':pick(['farmers_market','market','food_court','public_market'],3,4,.75),'super':pick(['supermarket','grocery_store'],3,2,.9),'local':pick([nat+'_restaurant'],5,2.5,.95,True)}
    # snap curated sights
    fix={}; STOP=set('the and of de la le di del von am der die das old town new city street museum park castle church market walk lane lanes tower square hill beach river lake view viewpoint gardens garden palace cathedral house'.split())
    big=[r for r in R if r[3]>=.7 and r[0]]
    for i,t in enumerate(cur[k]['todo']):
        w=[a for a in nz(t[0]).split() if len(a)>2 and a not in STOP]
        if not w: continue
        best=None
        for r in big:
            d=km(t[4],t[5],r[6],r[7])
            if d>.7: continue
            q=set(nz(r[0]).split()); s=sum(a in q for a in w)/len(w); s2=len(set(w)&q)/max(1,len(q))
            if s<.6 or s2<.5 or re.search('luggage|shooting|podoactiva|teqeja|golf|metro retiro|sante sport|arena inn|storage|apartment|renault|sharing|monomarks|lounge|guesthouse|catering|accro|caroussel|station|mercado',nz(r[0])) or r[1] and re.search('restaurant|hotel|parking|bus|cafe|store|shop|apart|bar$|lodging|bank|pharm|school|estate|service|hostel|rental|office|career|theat|sport|gallery|physio|clinic|health|education|organ|adventure|tour|transport|food|wall|travel',r[1]): continue
            sc=s+s2-d*.15
            if not best or sc>best[0]: best=(sc,d,r)
        if best and best[1]>.12 and best[0]>.9: fix[i]=[best[2][6],best[2][7]]; rep.append((round(best[1],2),k,t[0],best[2][0]))
        elif best and best[1]<=.12: pass
    more=[]
    curN=[set(a for a in nz(t[0]).split() if a not in STOP) for t in cur[k]['todo']]
    for ty,lab,n in ((['museum','art_museum','history_museum','science_museum','modern_art_museum'],'museum',5),(['park','botanical_garden','garden','national_park'],'park',4),(['lookout','scenic_viewpoint','viewpoint','observatory'],'view',2)):
        for p in pick(ty,12,4,.95,True):
            if any(c and c&set(nz(p['n']).split()) for c in curN): continue
            more.append({**p,'t':lab}); n-=1
            if n<=0: break
    out[k]={'hostels':hostels,'food':food,'fix':fix,'more':more}
json.dump(out,open(G+'/places.json','w'),ensure_ascii=False,separators=(',',':'))
cl=json.load(open(S+'/climate.json')); json.dump({k:cl[k] for k in C},open(G+'/climate.json','w'),separators=(',',':'))
for r in sorted(rep,reverse=True)[:45]: print(*r,sep=' | ')
print('snapped',len(rep)); print('size',os.path.getsize(G+'/places.json'))
for k in out: print(k,'Y:',[h['n'] for h in out[k]['hostels'] if h['y']],'| other:',[h['n'] for h in out[k]['hostels'] if not h['y']])
