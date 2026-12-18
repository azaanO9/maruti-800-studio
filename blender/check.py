"""Verify the saved file in a fresh, script-disabled Blender process."""
from pathlib import Path
import json
import math
import sys
from collections import Counter
import bpy
from mathutils import Vector

base = Path(sys.argv[-1]).resolve() if "--" in sys.argv else Path.cwd()
bpy.ops.wm.open_mainfile(filepath=str(base / "Type3.blend"),load_ui=False,use_scripts=False)
s = bpy.context.scene
spec = json.loads((base / "Type3-Assembly.json").read_text(encoding="utf8"))
control = s.objects["M800 | Controls"]
meshes = {ob.name:ob for ob in s.objects if ob.type=='MESH'}
assert set(meshes)==set(spec["parts"])
assert s.unit_settings.system=="METRIC"
lo = Vector((100,100,100))
hi = -lo
counts=Counter()
for name,ob in meshes.items():
    meta=spec["parts"][name]
    assert ob["Part"]==meta["label"] and ob["Assembly"]==meta["unit"]
    g=ob.data
    assert len(g.materials)==1 and g.materials[0].name==meta["material"], name
    assert g.uv_layers.active.name==("Paint UV" if meta["material"]=="Pearl ivory" else "Local UV")
    counts["meshes"]+=1
    counts["UV"]+=1
    counts["customNormals"]+=int(g.has_custom_normals)
    counts["faces"]+=len(g.polygons)
    counts["vertices"]+=len(g.vertices)
    if 'Mirror' not in name:
        for corner in ob.bound_box:
            p = ob.matrix_world @ Vector(corner)
            assert all(math.isfinite(x) for x in p), name
            for k in range(3):
                lo[k]=min(lo[k],p[k])
                hi[k]=max(hi[k],p[k])
size=[round(1000*n) for n in (hi-lo)]
print("Body mm",size,counts,flush=True)
assert size==[3335,1440,1405],size
assert counts["customNormals"]==len(meshes)
assert s.world and any(n.type=="TEX_ENVIRONMENT" and n.image.packed_file for n in s.world.node_tree.nodes)
def joint(k):
    return s.objects["Joint | "+k]
def pos(k):
    return joint(k).matrix_world.translation.copy()
def rot(k):
    return joint(k).matrix_world.to_quaternion().normalized()
def set_props(data):
    for k,v in data.items():
        control[k]=float(v)
    control.update_tag()
    bpy.context.view_layer.update()
def emission(name):
    return bpy.data.materials[name].node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"].default_value

home = {}
for k,v in spec["pivots"].items():
    x,y,z=v["at"]
    p=Vector((x,-z,y))
    assert (pos(k)-p).length<.00001, k
    home[k]=p
def live(k,parent):
    return pos(parent)+rot(parent)@(home[k]-home[parent])
qa={}
steps=16
max_error=0
for i in range(steps+1):
    t=i/steps
    set_props({"Tailgate":t,"Bonnet":t})
    assert abs(rot("Tailgate").angle-1.51*t)<.00003
    assert abs(rot("Bonnet").angle-1.12*t)<.00003
    max_error=max(max_error,(pos("Bonnet stay")-live("Bonnet stay","Bonnet")).length)
    for side in ("L","R"):
        rod,barrel="Hatch stay rod "+side,"Hatch stay barrel "+side
        axis=pos(barrel)-pos(rod)
        assert .329<axis.length<.523
        max_error=max(max_error,(pos(barrel)-live(barrel,"Tailgate")).length)
        for key in (rod,barrel):
            ray=rot(key)@(home[barrel]-home[rod]).normalized()
            max_error=max(max_error,(ray-axis.normalized()).length*axis.length)
assert max_error<.00001,max_error
assert abs(rot("Bonnet stay").angle-abs(spec["linkages"]["bonnetStayTurn"]-1.12))<.0001
qa["maxLinkErrorMM"]=max_error*1000
set_props({"Tailgate":0,"Bonnet":0})
angles={"Front L":1.06,"Front R":1.06,"Rear L":1.06,"Rear R":1.06,"Fuel flap":1.23}
set_props({**dict.fromkeys(angles,1),"Steering":.25,"Wheel roll":.25,"Speedometer":35})
for k,v in angles.items():
    assert abs(rot(k).angle-v)<.0001,k
assert abs(rot("Steering").angle-1.7)<.001
assert abs(rot("Speedometer").angle-.9475)<.001
for side in ("L","R"):
    assert rot("Steer "+side).angle>.09
    assert abs(s.objects['Hub | Steer '+side].rotation_euler.y+math.pi/2)<.0001
for k,mat in {"Lighting":"Reflector facets","Brake lights":"Rear stop","Indicators":"Turn reflector","Reverse lights":"Reversing parabola"}.items():
    set_props({k:1})
    assert emission(mat)>1,mat
    set_props({k:0})
    assert emission(mat)==0,mat
part=next(meshes[n] for n,m in spec["parts"].items() if m["unit"]=="hood")
p=part.matrix_world.translation.copy()
set_props({"Separation":1})
assert (part.matrix_world.translation-p).length>.35
report=dict(counts,xyzMM=size,supportPoses=steps+1,**qa)
print("Blender verification",report,flush=True)
(base/"checks"/"blender.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf8", newline="\n")
