"""Natural Earth (public domain) -> public/terrain.jpg (Web Mercator crop) and src/data/generated/europe.json (borders, lakes, rivers)."""
import sys,zipfile,io,json,math,urllib.request,shapely,shapely.geometry as sg,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
Z,H=sys.argv[1],sys.argv[2]; B=(-13.0,34.0,33.0,66.5)
z=zipfile.ZipFile(Z); n=[x for x in z.namelist() if x.endswith('.tif')][0]; open(Z+'.tif','wb').write(z.read(n))
im=Image.open(Z+'.tif').convert('RGB'); W,HH=im.size; ppd=W/360
a=np.asarray(im.crop((int((B[0]+180)*ppd),int((90-B[3])*ppd),int((B[2]+180)*ppd),int((90-B[1])*ppd)))); h,w,_=a.shape
my=lambda la:math.log(math.tan(math.pi/4+math.radians(la)/2)); y0,y1=my(B[3]),my(B[1]); ow=2700; oh=round(ow*(y0-y1)/math.radians(B[2]-B[0]))
lat=np.degrees(2*np.arctan(np.exp(np.linspace(y0,y1,oh)))-math.pi/2); r=np.clip((B[3]-lat)*ppd,0,h-1).astype(int); c=(np.linspace(0,1,ow)*(w-1)).astype(int)
Image.fromarray(a[r][:,c]).save(H+'/src/assets/terrain.jpg',quality=80,optimize=True); print('terrain',ow,oh,W)
R='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'; box=sg.box(-25,30,45,72); out={}
def g(f): return json.loads(urllib.request.urlopen(R+f,timeout=90).read())['features']
def simp(x,t): return json.loads(shapely.to_geojson(shapely.set_precision(shapely.simplify(shapely.intersection(shapely.make_valid(sg.shape(x)),box),t),.005)))
for key,f,t,keep in (('land','ne_50m_admin_0_countries.geojson',.012,lambda p:{'a':p.get('ISO_A2_EH'),'n':p['NAME']}),('lakes','ne_50m_lakes.geojson',.01,lambda p:{}),('rivers','ne_50m_rivers_lake_centerlines.geojson',.015,lambda p:{})):
    fs=[]
    for q in g(f):
        s=simp(q['geometry'],t)
        if s.get('coordinates') or s.get('geometries'): fs.append({'type':'Feature','properties':keep(q['properties']),'geometry':s})
    out[key]={'type':'FeatureCollection','features':fs}; print(key,len(fs))
json.dump(out,open(H+'/src/data/generated/europe.json','w'),separators=(',',':'))
