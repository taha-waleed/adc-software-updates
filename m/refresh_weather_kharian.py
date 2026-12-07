"""Fetch a public fixed-city forecast; never access clinic data."""
import json,urllib.request,urllib.error,datetime,email.utils,os
from pathlib import Path
p=Path('m/weather-kharian.json')
now=datetime.datetime.now(datetime.timezone.utc)
def utc(s): return datetime.datetime.fromisoformat(s.replace('Z','+00:00'))
def fmt(d): return d.isoformat().replace('+00:00','Z')
def expiry(headers):
 try:return email.utils.parsedate_to_datetime(headers['Expires']).astimezone(datetime.timezone.utc)
 except:return now+datetime.timedelta(minutes=30)
old={}
if p.exists():
 try:old=json.loads(p.read_text())
 except Exception:pass
if old.get('expires') and utc(old['expires'])>now:
 print('Weather cache still valid');raise SystemExit(0)
url='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=32.811&lon=73.865'
headers={'User-Agent':'MediLabX/10.4.22 (+https://github.com/taha-waleed/adc-software-updates)','Accept':'application/json'}
if old.get('lastModified'):headers['If-Modified-Since']=old['lastModified']
try:
 with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=25) as r:
  data=json.load(r);expires=expiry(r.headers);modified=r.headers.get('Last-Modified','')
except urllib.error.HTTPError as e:
 if e.code==304 and old.get('points'):
  old.update(checkedAt=fmt(now),expires=fmt(expiry(e.headers)))
  p.write_text(json.dumps(old,ensure_ascii=False,separators=(',',':'))+'\n');print('Weather cache revalidated');raise SystemExit(0)
 raise
props=data['properties'];points=[]
for t in props['timeseries']:
 dt=utc(t['time'])
 if dt<now-datetime.timedelta(hours=2) or dt>now+datetime.timedelta(hours=24):continue
 d=t['data'];v=d['instant']['details'];next_h=d.get('next_1_hours') or d.get('next_6_hours') or {}
 points.append(dict(time=t['time'],temp=v['air_temperature'],humidity=v.get('relative_humidity'),wind=v.get('wind_speed'),symbol=next_h.get('summary',{}).get('symbol_code','')))
assert points and any(abs((utc(x['time'])-now).total_seconds())<=7200 for x in points),'No near-current forecast'
result=dict(schema=1,location='Kharian',source='MET Norway',checkedAt=fmt(now),updatedAt=props['meta']['updated_at'],expires=fmt(expires),lastModified=modified,points=points)
p.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print('MET Norway data verified:',len(points),'forecast points, provider update',result['updatedAt'])
