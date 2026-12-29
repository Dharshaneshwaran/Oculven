"""Convert the original EyeMech ε3.2 MG90s - A.3mf from Will Cogley.
Usage from studio: python tools/convert.py "path/to/EyeMech ε3.2 MG90s - A.3mf"
Requires NumPy. The output remains CC BY-NC-SA 4.0.
"""
import sys,zipfile,xml.etree.ElementTree as ET
import numpy as np
z=zipfile.ZipFile(sys.argv[1]);c=ET.fromstring(z.read('Metadata/model_settings.config'))
import re
xml=z.read('3D/3dmodel.model').decode()
objs={int(k):v for k,v in re.findall(r'<object id="(\d+)"[^>]*>(.*?)</object>',xml,re.S)}
def mesh(i):
 a=objs[i]
 verts=np.fromstring(re.sub(r'[^0-9.eE+\- ]','',a.split('<vertices>')[1].split('</vertices>')[0].replace('vertex','').replace('"',' ')),sep=' ').reshape(-1,3)
 faces=np.array(re.findall(r'v1="(\d+)" v2="(\d+)" v3="(\d+)"',a),dtype='i')
 return verts,faces
def parts():
 for p in c.iter('part'):
  i=int(p.get('id'));v,f=mesh(i)
  off=np.array([float(k.get('value')) for k in p if 'offset' in k.get('key','')])
  yield i,v+off,f
from pathlib import Path
out=Path('public');out.mkdir(exist_ok=True)
with open(out/'eyemech-a.bin','wb') as fp:
 for i,v,f in parts():
  assert f.min()>=0 and f.max()<len(v)<65535 and len(f)==objs[i].count('<triangle ')
  # Reposition duplicate eye and support copies, then register the two
  # centered outer supports at their pivot. Omit the original PCB clips.
  if i==3:v[:,0]+=75
  if i==11:v[:,0]+=27.1
  if i in [7,9]:v+=np.array([62.1 if i==7 else -62.1,27.14,-10.61])
  if i in [13,15]:continue
  np.array([i,len(v),f.size],dtype='<u4').tofile(fp)
  v.astype('<f4').tofile(fp);f.astype('<u2').tofile(fp)
  if f.size%2:fp.write(b'\0\0')
print(fp.tell() if not fp.closed else fp.name)