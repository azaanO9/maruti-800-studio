"""Build Type3.blend from the quad OBJ and the matching assembly manifest.
Run with Blender 4.5 in background mode, passing the asset directory after --.
"""
from pathlib import Path
import sys
import math
import json
import time
from collections import Counter
import bpy
from mathutils import Matrix, Vector, Quaternion

root = Path(sys.argv[-1]).resolve() if "--" in sys.argv else Path.cwd()
spec = json.loads((root / "Type3-Assembly.json").read_text(encoding="utf-8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Maruti 800 | Type 3"
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "MILLIMETERS"
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.resolution_x = 2400
scene.render.resolution_y = 1500
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
start = time.time()
bpy.ops.wm.obj_import(filepath=str(root / "Type3.obj"), use_split_objects=True,
    use_split_groups=False, validate_meshes=True, forward_axis="NEGATIVE_Z", up_axis="Y")
original = list(bpy.data.objects)
names = {o.name for o in original}
mismatch = names.symmetric_difference(spec["parts"])
if mismatch:
    raise ValueError("Object map differs from OBJ " + repr(sorted(mismatch)[:6]))
print("Imported",len(names),"editable components",flush=True)


def xyz(v):
    """Y-up metres to Blender Z-up metres."""
    return Vector((v[0], -v[2], v[1]))


folders = {}
def folder(path):
    path = tuple(path)
    if not path:
        return scene.collection
    if path not in folders:
        parent = folder(path[:-1])
        coll = bpy.data.collections.new(path[-1].replace("_", " "))
        parent.children.link(coll)
        folders[path] = coll
    return folders[path]


rig = folder(("00 | Rig",))
rig.color_tag = "COLOR_04"
def empty(name, parent=None, at=(0, 0, 0), size=0.025):
    o=bpy.data.objects.new(name, None)
    rig.objects.link(o)
    o.empty_display_type="PLAIN_AXES"
    o.empty_display_size=size
    o.parent=parent
    o.location=at
    return o


control = empty("M800 | Controls", size=0.12)
control.empty_display_type = "CIRCLE"
control.show_name = False
def prop(key, low, high, note):
    control[key] = 0.0
    control.id_properties_ui(key).update(min=low, max=high, soft_min=low, soft_max=high,
        default=0.0, precision=3, description=note)


for k in ("Front L", "Front R", "Rear L", "Rear R", "Bonnet", "Tailgate", "Fuel flap"):
    prop(k, 0.0, 1.0, "Opening fraction for " + k)
prop("Steering", -1.0, 1.0, "Negative right, positive left")
prop("Wheel roll", -36.0, 36.0, "Common wheel roll in turns")
prop("Speedometer", 0.0, 140.0, "Pointer setting in km/h")
prop("Lighting", 0.0, 1.0, "Headlamp and tail lamp glow")
prop("Brake lights", 0.0, 1.0, "Bright filament of the rear stop chamber")
prop("Indicators", 0.0, 1.0, "Rear amber bulbs behind the clear circular lenses")
prop("Reverse lights", 0.0, 1.0, "White reversing lamps")
prop("Separation", 0.0, 1.0, "Spread assemblies with closures in their rest positions")


def drive(obj, data_path, axis, key, formula):
    curve = obj.driver_add(data_path) if axis is None else obj.driver_add(data_path, axis)
    var = curve.driver.variables.new()
    var.name = "v"
    var.type = "SINGLE_PROP"
    var.targets[0].id = control
    var.targets[0].data_path = '["'+key+'"]'
    curve.driver.expression = formula
    return curve


pivots, wheels, offsets = {}, {}, {}
for key, frame in spec["pivots"].items():
    o = empty("Joint | "+key, control, xyz(frame["at"]), 0.045)
    pivots[key] = o
    if key in ("Bonnet", "Tailgate"):
        drive(o, "rotation_euler", 1, key, "v*1.12" if key=="Bonnet" else "-v*1.51")
    elif key == "Fuel flap":
        drive(o, "rotation_euler", 2, key, "-v*1.23")
    elif key.startswith(("Front ", "Rear ")):
        drive(o, "rotation_euler", 2, key, "-v*1.06" if key.endswith("L") else "v*1.06")
    elif key.startswith(("Steer ", "Axle ")):
        if key.startswith("Steer "):
            drive(o, "rotation_euler", 2, "Steering",
                "v*(0.567 if v>0 else 0.440)" if key.endswith("L") else "v*(0.440 if v>0 else 0.567)")
        wheels[key] = empty("Hub | "+key, o)
        drive(wheels[key],"rotation_euler",1,"Wheel roll","-v*6.28318530718")
    elif key=="Steering":
        q = frame["q"]
        axis = xyz(Quaternion((q[3],q[0],q[1],q[2])) @ Vector((1,0,0)))
        o.rotation_mode = "AXIS_ANGLE"
        o.rotation_axis_angle = [0, *axis]
        drive(o,"rotation_axis_angle",0,"Steering","-v*6.8")
    elif key=="Speedometer":
        drive(o,"rotation_euler",0,"Speedometer","-v*3.79/140")


def add_spread(parent, item):
    delta = xyz(item["shift"])
    if delta.length < 0.000001:
        return parent
    key = (parent.name, tuple(delta))
    if key in offsets:
        return offsets[key]
    o = empty("Separate | "+item["unit"]+" | "+str(item["layer"]),parent,size=.009)
    for i in range(3):
        if abs(delta[i]) > 1e-6:
            drive(o,"location",i,"Separation",f"v*{delta[i]:.7f}")
    offsets[key] = o
    return o


def material(name, row):
    m=bpy.data.materials.new("M800 "+name)
    m.diffuse_color=(*row["color"],row["opacity"])
    m.use_nodes=True
    tree=m.node_tree
    nodes=tree.nodes
    links=tree.links
    surface=nodes.get("Principled BSDF")
    out=nodes.get("Material Output")
    surface.location=(50,80)
    out.location=(625,80)
    inputs=surface.inputs
    inputs["Base Color"].default_value=(*row["color"],1)
    inputs["Roughness"].default_value=row["rough"]
    inputs["Metallic"].default_value=row["metal"]
    inputs["Coat Weight"].default_value=row["coat"]
    inputs["Coat Roughness"].default_value=row["coatRough"]
    if "Pearl ivory" == name:
        surface.label="Body colour | Paint UV"
        inputs["Coat IOR"].default_value=1.49
    if row["opacity"]<1:
        # Two material interfaces share the opacity of one moulded cover.
        m.surface_render_method="DITHERED"
        transparent=nodes.new("ShaderNodeBsdfTransparent")
        transparent.location=(60,340)
        mix=nodes.new("ShaderNodeMixShader")
        mix.location=(380,160)
        facing=nodes.new("ShaderNodeLayerWeight")
        facing.location=(-500,390)
        ramp=nodes.new("ShaderNodeMapRange")
        ramp.location=(-250,450)
        ramp.inputs["To Min"].default_value=max(.037,1-math.sqrt(1-row["opacity"]))
        ramp.inputs["To Max"].default_value=min(.88,.33+.7*row["opacity"])
        links.new(facing.outputs["Facing"],ramp.inputs["Value"])
        links.new(ramp.outputs["Result"],mix.inputs[0])
        links.new(transparent.outputs[0],mix.inputs[1])
        links.new(surface.outputs[0],mix.inputs[2])
        links.new(mix.outputs[0],out.inputs["Surface"])
    if name in {"Reflector","Reflector facets","Rear stop","Stop optic"}:
        red=name in {"Rear stop","Stop optic"}
        inputs["Emission Color"].default_value=(1,.021,.006,1) if red else (1,.838,.615,1)
        curve=drive(inputs["Emission Strength"],"default_value",None,"Lighting","v*1.5" if red else "v*3.4")
        if red:
            stop=curve.driver.variables.new()
            stop.name="stop"
            stop.type="SINGLE_PROP"
            stop.targets[0].id=control
            stop.targets[0].data_path='["Brake lights"]'
            curve.driver.expression="max(v*1.5,stop*5.5)"
    if name in {"Turn reflector","Reversing parabola"}:
        indicator=name=="Turn reflector"
        inputs["Emission Color"].default_value=(1,.187,.002,1) if indicator else (1,.82,.59,1)
        drive(inputs["Emission Strength"],"default_value",None,"Indicators" if indicator else "Reverse lights","v*4.5")
    # The tiny grain is in object-space metres, independent of the UV map.
    if name in {"Velour","Rim grain","Seat inserts","Door insert","Tire","ABS","Dash vinyl","Seal","Charcoal moulding","Warm grey textured vinyl","Basalt"}:
        fabric = name in {"Velour","Seat inserts","Door insert"}
        coord=nodes.new("ShaderNodeTexCoord")
        coord.location=(-830,80)
        noise=nodes.new("ShaderNodeTexNoise")
        noise.location=(-605,80)
        noise.inputs["Scale"].default_value=1750 if fabric else 2300
        noise.inputs["Detail"].default_value=2
        bump=nodes.new("ShaderNodeBump")
        bump.location=(-236,30)
        bump.inputs["Strength"].default_value=.21 if fabric else .12
        bump.inputs["Distance"].default_value=.00032 if fabric else .00013
        links.new(coord.outputs["Object"],noise.inputs["Vector"])
        links.new(noise.outputs["Fac"],bump.inputs["Height"])
        links.new(bump.outputs["Normal"],inputs["Normal"])
        if fabric: inputs["Sheen Weight"].default_value=.13
    return m


palette = {name:material(name,m) for name,m in spec["materials"].items()}
stats = Counter()
for ob in original:
    meta = spec["parts"][ob.name]
    sub = folder(meta["path"])
    for coll in list(ob.users_collection):
        coll.objects.unlink(ob)
    sub.objects.link(ob)
    ob["Part"] = meta["label"]
    ob["Assembly"] = meta["unit"]
    mesh = ob.data
    mesh.materials.clear()
    mesh.materials.append(palette[meta["material"]])
    stats["materials assigned"]+=1
    stats["custom normals"]+=int(mesh.has_custom_normals)
    stats["faces"]+=len(mesh.polygons)
    stats["vertices"]+=len(mesh.vertices)
    if mesh.uv_layers:
        mesh.uv_layers.active.name = "Paint UV" if meta["material"]=="Pearl ivory" else "Local UV"
        stats["UV mapped"]+=1
    # Keep the authored corner normals. Move the origin to the part so
    # extracting a washer, trim strip or hinge for editing is convenient.
    pivot = meta["joint"]
    parent = pivots.get(pivot, control)
    at = xyz(spec["pivots"][pivot]["at"]) if pivot else Vector((0,0,0))
    if pivot in wheels and not meta["label"].startswith(("Caliper","Drum fixed")):
        parent=wheels[pivot]
    centre=sum((Vector(v) for v in ob.bound_box),Vector())*.125
    mesh.transform(Matrix.Translation(-centre))
    ob.parent=add_spread(parent,meta)
    ob.location=ob.rotation_euler.to_quaternion() @ centre - at
    ob.select_set(False)

# Rigid bonnet stay and telescopic hatch struts. The aiming constraint
# applies the shortest swing from each closed direction to its live eye.
# Cancelling the initial basis keeps the pressed parts in their OBJ poses.
prop_joint = pivots["Bonnet stay"]
prop_joint.parent = pivots["Bonnet"]
prop_joint.location -= pivots["Bonnet"].location
turn = spec["linkages"]["bonnetStayTurn"]
u = "min(1,max(0,(v-.58)/.42))"
drive(prop_joint, "rotation_euler", 1, "Bonnet", f"-{turn:.12f}*{u}**2*(3-2*{u})")
for side in ("L", "R"):
    rod = pivots["Hatch stay rod "+side]
    barrel = pivots["Hatch stay barrel "+side]
    axis = (barrel.location-rod.location).normalized()
    basis = Vector((0,0,1)).rotation_difference(axis)
    moving = empty("Hatch eye | "+side, pivots["Tailgate"],
                   barrel.location-pivots["Tailgate"].location, .012)
    fixed = empty("Hatch axis | "+side, control, rod.location.copy(), .012)
    fixed.rotation_mode = 'QUATERNION'
    fixed.rotation_quaternion = basis
    track = fixed.constraints.new("DAMPED_TRACK")
    track.track_axis = 'TRACK_Z'
    track.target = moving
    rod.parent = fixed
    rod.location = (0,0,0)
    rod.rotation_mode = 'QUATERNION'
    rod.rotation_quaternion = basis.inverted()
    barrel.constraints.new("COPY_LOCATION").target = moving
    barrel.constraints.new("COPY_ROTATION").target = rod

for mat in list(bpy.data.materials):
    if not mat.users:
        bpy.data.materials.remove(mat)
for name,m in palette.items():
    m.name=name
for key,coll in folders.items():
    if len(key)==1:
        coll.color_tag = ("COLOR_04" if key[0].startswith("00") else "COLOR_05" if key[0] in
            {"Doors_and_lids","Lamps","Body_shell","Bumpers_and_grille"} else "COLOR_02" if key[0]=="Cabin" else "COLOR_06")
        if coll.name.isupper():
            coll.name=coll.name.title().replace("Hvac","HVAC")
print(stats,flush=True)
assert stats["UV mapped"]==len(original)

# A packed CC0 environment gives immediate paint and glass reflections
# in rendered mode. The stage contains no extra meshes.
world=bpy.data.worlds.new("Studio | softbox")
world.use_nodes=True
scene.world=world
nodes=world.node_tree.nodes
links=world.node_tree.links
env_path = root/"studio_small_08_1k.hdr"
if env_path.exists():
    env=nodes.new("ShaderNodeTexEnvironment")
    env.location=(-500,130)
    env.image=bpy.data.images.load(str(env_path))
    env.image.pack()
    bg=nodes.get("Background")
    bg.inputs["Strength"].default_value=.85
    links.new(env.outputs["Color"],bg.inputs["Color"])
    coord=nodes.new("ShaderNodeTexCoord")
    mapping=nodes.new("ShaderNodeMapping")
    coord.location=(-1070,130)
    mapping.location=(-823,130)
    mapping.inputs["Rotation"].default_value[2]=1.6
    links.new(coord.outputs["Generated"],mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"],env.inputs["Vector"])

stage = folder(("Studio",))
lens=bpy.data.cameras.new("Type 3 | 56 mm")
lens.lens=56
camera=bpy.data.objects.new("Studio camera", lens)
stage.objects.link(camera)
camera.location=(-5.16,-4.02,1.69)
target=Vector((-.095,0,.676))
camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
scene.camera=camera
camera.hide_set(True)

text=bpy.data.texts.new("START HERE")
text.write("""MARUTI 800   /   TYPE 3

Select M800 | Controls under 00 | Rig and open Object Properties → Custom Properties.
Use the seven opening sliders from 0 to 1. Steering, wheel roll, speedometer,
lamp brightness and assembly separation are independent. For an exploded
inspection, close the lids and doors and centre the steering first.

All meshes are named, individually editable and grouped in the Outliner.
The driver sits on the right. The vehicle faces negative X. One unit is one metre.
The paint material uses a dedicated Paint UV map. Paint-UV.svg is the guide.
A material change to Pearl ivory affects the whole body.
Other UV coordinates are local to the components. The lamp, glass and
textile finishes use native Blender materials. The studio HDR image is packed.
This is an independent reference-based model. Mechanical details and clearances
are for visualisation, not verified manufacturing or crash-test data.

Battery adapted from vinish.dev under CC BY 4.0. See GUIDE.md for credits.
Studio Small 08 from Poly Haven under CC0.
""")
bpy.context.view_layer.objects.active=control
control.select_set(True)
for workspace in bpy.data.screens:
    for area in workspace.areas:
        if area.type=="VIEW_3D":
            sp=area.spaces.active
            sp.overlay.show_floor=False
            sp.overlay.show_axis_x=False
            sp.overlay.show_axis_y=False
            sp.overlay.show_extras=False
            sp.overlay.show_relationship_lines=False
            sp.shading.type="SOLID"
            sp.shading.color_type="MATERIAL"
            sp.shading.light="STUDIO"
            sp.shading.show_cavity=True
            sp.shading.cavity_type="WORLD"
            sp.clip_start=.005
            sp.clip_end=100
            sp.region_3d.view_distance=5.2
            sp.region_3d.view_location=target
            sp.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
        elif area.type=="PROPERTIES":
            area.spaces.active.context="OBJECT"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/"Type3.blend"),compress=True)
print("Saved Type3.blend",round(time.time()-start,1),"s",flush=True)
