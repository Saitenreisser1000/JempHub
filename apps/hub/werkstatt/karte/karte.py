# Grundkarte der Maps-Seite, hell und dunkel: python3 karte.py <Ordner mit Rohdaten>
# Schreibt src/img/karte-hell.webp und karte-dunkel.webp (2880x1620). Braucht numpy, opencv, rasterio, shapely und Chrome (CHROME).
# Rohdaten: Natural Earth 1:10m, gemeinfrei. Aus github.com/nvkelso/natural-earth-vector (geojson, hier mit Endung .json):
# ne_10m_rivers_lake_centerlines, ne_10m_rivers_europe, ne_10m_lakes_europe, ne_10m_lakes, ne_10m_admin_1_states_provinces;
# aus natural-earth-raster: 10m_rasters/SR_HR/SR_HR.tif als sr.tif.
# Lage eines Ortes in Kartenpunkten (1440x810), für „karte“ in projekte.json: x = (Länge-12.3)*300, y = (49.1-Breite)*450
import json,os,subprocess,sys,tempfile,numpy as np,cv2,rasterio
from rasterio.windows import from_bounds
from shapely.geometry import shape,box,LineString
from shapely.ops import unary_union,linemerge
G=sys.argv[1].rstrip('/')+'/';L0,L1,B0,B1=12.3,17.1,47.3,49.1
K=300;KY=450;W=round((L1-L0)*K);H=round((B1-B0)*KY)  # 1440x810
def P(x,y):return((x-L0)*K,(B1-y)*KY)
clip=box(L0-.2,B0-.2,L1+.2,B1+.2)
def lin(g):
    if g.is_empty:return[]
    if g.geom_type in('LineString','LinearRing'):return[list(g.coords)]
    if g.geom_type=='Polygon':return[list(g.exterior.coords)]
    return[q for h in getattr(g,'geoms',[]) for q in lin(h)]
def glatt(p,n=2):
    for _ in range(n):
        q=[p[0]]
        for a,b in zip(p,p[1:]):q+=[(.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]),(.25*a[0]+.75*b[0],.25*a[1]+.75*b[1])]
        p=q+[p[-1]]
    return p
def d(ps,z=False):return ''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in glatt([P(a,b) for a,b,*_ in p]))+('Z' if z else '') for p in ps if len(p)>1)
fl={}
for f in('ne_10m_rivers_lake_centerlines','ne_10m_rivers_europe'):
    for x in json.load(open(G+f+'.json'))['features']:
        g=x['geometry']
        if not g or not g['coordinates']:continue
        g=shape(g)
        if not g.intersects(clip):continue
        n=x['properties'].get('name') or '-';fl.setdefault(n,[]).extend(lin(g.intersection(clip)))
seen=[]
for f in('ne_10m_lakes_europe','ne_10m_lakes'):
    for x in json.load(open(G+f+'.json'))['features']:
        g=x['geometry']
        if not g or not g['coordinates']:continue
        g=shape(g).buffer(0)
        if g.intersects(clip):seen+=lin(g.intersection(clip))
land,staat={}, {}
for x in json.load(open(G+'ne_10m_admin_1_states_provinces.json'))['features']:
    p=x['properties'];g=x['geometry']
    if p['adm0_a3'] not in('AUT','DEU','CZE','SVK','HUN','SVN') or not g:continue
    g=shape(g).buffer(0)
    if not g.intersects(clip):continue
    staat.setdefault(p['adm0_a3'],[]).append(g.intersection(clip.buffer(.3)))
    if p['adm0_a3']=='AUT':land[p['name']]=g.intersection(clip.buffer(.3))
sg={k:unary_union(v).buffer(.004).buffer(-.004) for k,v in staat.items()}
at=sg['AUT'];lg=unary_union([v.boundary for v in land.values()]).difference(at.boundary.buffer(.02))
r=rasterio.open(G+'sr.tif');a=r.read(1,window=from_bounds(L0,B0,L1,B1,r.transform)).astype('f4')
b=cv2.GaussianBlur(cv2.resize(a,(W*2,H*2),interpolation=cv2.INTER_CUBIC),(0,0),3);m=np.median(a)
rauh=cv2.GaussianBlur(np.abs(a-cv2.GaussianBlur(a,(0,0),3)),(0,0),2.2)
R=np.clip(cv2.resize(np.clip(rauh/18,0,1),(W*2,H*2),interpolation=cv2.INTER_CUBIC),0,1)[...,None]
S=np.tanh((b-m)/np.where(b<m,95,45))[...,None];korn=cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,b.shape).astype('f4'),(0,0),1.2)[...,None]
farbe=lambda h:np.array([int(h[i:i+2],16) for i in(5,3,1)],'f4')
GROSS=('Donau','Danube');MITTEL=('Inn','Salzach','Enns','Traun','Vltava','Morava','Mur','Dyje','-')
def fluesse(c,f,o=1):return ''.join(f'<path d="{d(v)}" fill="none" stroke="{c}" stroke-opacity="{o}" stroke-linecap="round" stroke-linejoin="round" stroke-width="{(5 if n in GROSS else 2.4 if n in MITTEL else 1.3)*f:.2f}"/>' for n,v in fl.items())
#         Licht, Mitte, Schatten, Berge, Ausland (Farbe, Deckung), Grenze, Saum, Wasser, Ufer, Körnung
FARBEN={'hell':('#EAF5E6','#C3DFC4','#6FA184','#9DBFA6','#F4FAF3',.52,'#3E7357','#FBFEF9','#4F97A8','#F4FAF3',5),
  'dunkel':('#587C68','#33503F','#14241C','#2A4637','#101815',.5,'#8FD3A9','#101815','#5FA9BC','#101815',3)}
for name,(hell,mit,dun,berg,aus,ausd,grenze,saum,wasser,ufer,k) in FARBEN.items():
    g=farbe(mit)*(1-R*.55)+farbe(berg)*R*.55;g=np.where(S>0,g+(farbe(hell)-g)*S*.95,g+(farbe(dun)-g)*(-S)*.95)+korn*k
    with tempfile.TemporaryDirectory() as t:
        cv2.imwrite(t+'/relief.png',np.clip(g,0,255).astype('u1'));A=d(lin(at),True)
        open(t+'/k.html','w').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><image href="relief.png" width="{W}" height="{H}"/><path fill-rule="evenodd" d="M-9-9H{W+9}V{H+9}H-9Z{A}" fill="{aus}" fill-opacity="{ausd}"/>'
          f'<path d="{d(lin(lg))}" fill="none" stroke="{saum if name=="hell" else grenze}" stroke-opacity="{.75 if name=="hell" else .35}" stroke-width="1.3" stroke-dasharray="1 5" stroke-linecap="round"/><path d="{A}" fill="none" stroke="{saum}" stroke-width="6" stroke-opacity=".5"/><path d="{A}" fill="none" stroke="{grenze}" stroke-width="1.6"/>'
          +fluesse(ufer,1.9,.55)+fluesse(wasser,1)+f'<path d="{d(seen,True)}" fill="{wasser}" stroke="{ufer}" stroke-opacity=".6"/></svg>')
        subprocess.run([os.environ.get('CHROME','google-chrome'),'--headless=new','--no-sandbox','--hide-scrollbars','--allow-file-access-from-files','--force-device-scale-factor=2',f'--window-size={W},{H}',f'--screenshot={t}/k.png',f'file://{t}/k.html'],check=True,capture_output=True)
        b2=cv2.imread(t+'/k.png');assert b2.shape[:2]==(H*2,W*2),b2.shape
        cv2.imwrite(os.path.join(os.path.dirname(os.path.abspath(__file__)),f'../../src/img/karte-{name}.webp'),b2,[cv2.IMWRITE_WEBP_QUALITY,78])
