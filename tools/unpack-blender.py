"""Takes what tools/blender/sgkit.py packed in Blender and writes js/models/<name>.js and assets/models/<name>.jpg.
python3 -I tools/unpack-blender.py <the answer saved as json>"""
import base64,json,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=json.load(open(sys.argv[1]));r=d['result']['SGPACK'] if 'result' in d else d
assert r['name'].isalnum()
open(f"{root}/js/models/{r['name']}.js",'w').write('// Made in Blender (tools/blender). groups: part, material, mirrored, outline, vertices, indices\nexport default '+json.dumps({k:r[k] for k in('scale','groups','geo')},separators=(',',':'))+';\n')
open(f"{root}/assets/models/{r['name']}.jpg",'wb').write(base64.b64decode(r['tex']))
print(r['name'],'tris',r['tris'],'verts',r['verts'],'bake',r.get('bake'),'geo KB',len(r['geo'])//1024,'tex KB',len(r['tex'])*3//4096)
