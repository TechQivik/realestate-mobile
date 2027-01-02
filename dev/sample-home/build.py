"""Makes the sample home: 360 degree pictures, and 3D models for AR. Nothing here is a real property.

    python3 -m venv .venv && .venv/bin/pip install bpy pillow
    .venv/bin/python dev/sample-home/build.py models public/sample
    .venv/bin/python dev/sample-home/build.py living public/sample     # or kitchen, bedroom, bedroom2; minutes each

Units are metres, x = east, y = north, z = up. Every picture is taken facing north, so north is yaw 0.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix

WHAT, OUT = sys.argv[1], os.path.abspath(sys.argv[2])
WIDTH = int(sys.argv[3]) if len(sys.argv) > 3 else 6144
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 8
PICTURE = WHAT != 'models'
CEILING = 2.8
EYE = 1.5
# The angles of the links in src/app/features/tour/tour.ts follow from these places and DOORS.
CAMERAS = {'living': (3.5, 2.5), 'kitchen': (1.75, 6.1), 'bedroom': (7.0, 3.4), 'bedroom2': (7.2, 6.2)}

COLORS = {
    'wall': (.83, .80, .74), 'ceiling': (.93, .93, .92), 'navy': (.07, .13, .26), 'floor': (.50, .33, .19),
    'tile': (.72, .70, .66), 'wood': (.36, .20, .10), 'pale': (.62, .45, .28), 'white': (.85, .85, .83),
    'sofa': (.40, .38, .35), 'cushion': (.06, .20, .55), 'linen': (.82, .79, .72), 'blanket': (.15, .27, .38),
    'black': (.015, .015, .018), 'steel': (.55, .56, .57), 'stone': (.09, .09, .10), 'rug': (.44, .42, .40),
    'leaf': (.07, .24, .07), 'clay': (.52, .23, .13), 'curtain': (.80, .74, .63), 'glass': (.5, .65, .7),
    'grass': (.12, .22, .07), 'art': (.80, .44, .24), 'lamp': (1, .86, .66), 'city': (.60, .56, .50),
}
ROUGH = {'steel': .25, 'black': .18, 'stone': .2, 'tile': .25, 'floor': .38, 'glass': .05, 'wood': .4, 'pale': .45}
materials = {}


def material(name):
    if name in materials:
        return materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes['Principled BSDF']
    color = (*COLORS[name], 1)
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = ROUGH.get(name, .75)
    shader.inputs['Metallic'].default_value = .9 if name == 'steel' else 0
    if name == 'lamp' and PICTURE:
        shader.inputs['Emission Color'].default_value = color
        shader.inputs['Emission Strength'].default_value = 6
    # Patterns only exist in Blender, so the exported models keep plain colours.
    if PICTURE and name in ('floor', 'tile', 'wood', 'pale', 'rug', 'sofa', 'curtain', 'blanket'):
        place = nodes.new('ShaderNodeTexCoord')
        scale = nodes.new('ShaderNodeMapping')
        links.new(place.outputs['Object'], scale.inputs['Vector'])
        if name in ('floor', 'tile'):
            pattern = nodes.new('ShaderNodeTexBrick')
            plank = name == 'floor'
            pattern.inputs['Scale'].default_value = 1
            pattern.inputs['Brick Width'].default_value = 1.4 if plank else .6
            pattern.inputs['Row Height'].default_value = .16 if plank else .6
            pattern.inputs['Mortar Size'].default_value = .002 if plank else .003
            pattern.offset = .37 if plank else 0
            pattern.inputs['Color1'].default_value = color
            pattern.inputs['Color2'].default_value = (*(c * (.72 if plank else .96) for c in color[:3]), 1)
            pattern.inputs['Mortar'].default_value = (*(c * .35 for c in color[:3]), 1)
            links.new(pattern.outputs['Color'], shader.inputs['Base Color'])
        else:
            pattern = nodes.new('ShaderNodeTexNoise')
            grain = name in ('wood', 'pale')
            scale.inputs['Scale'].default_value = (2, 24, 24) if grain else (90, 90, 90)
            pattern.inputs['Detail'].default_value = 5
            ramp = nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .3, .7
            ramp.color_ramp.elements[0].color = (*(c * (.62 if grain else .75) for c in color[:3]), 1)
            ramp.color_ramp.elements[1].color = (*(min(1, c * 1.15) for c in color[:3]), 1)
            links.new(pattern.outputs['Fac'], ramp.inputs['Fac'])
            links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
        links.new(scale.outputs['Vector'], pattern.inputs['Vector'])
    materials[name] = m
    return m


def finish(obj, color, bevel=0.0, smooth=False):
    obj.data.materials.append(material(color))
    if bevel:
        bpy.context.view_layer.objects.active = obj
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments = bevel, 4 if PICTURE else 2
        bpy.ops.object.modifier_apply(modifier='bevel')
    if bevel or smooth:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(40)) if PICTURE else bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return obj


def box(x, y, z, w, d, h, color, bevel=0.0):
    """x, y is the middle and z the underside."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2))
    obj = bpy.context.object
    obj.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, color, bevel)


def rod(x, y, z, r, h, color, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=32 if PICTURE else 20, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2))
    return finish(bpy.context.object, color, smooth=True)


def ball(x, y, z, r, color, stretch=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24 if PICTURE else 12, ring_count=12 if PICTURE else 8, radius=r, location=(x, y, z))
    bpy.context.object.scale = stretch
    return finish(bpy.context.object, color, smooth=True)


def put(parts, x, y, turn=0):
    """Moves furniture, built around 0,0 with its back to the north, into the room."""
    move = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    bpy.context.view_layer.update()
    for part in parts:
        part.matrix_world = move @ part.matrix_world
    return parts


# --- furniture, in real sizes ---
def sofa():
    parts = [box(0, 0, .08, 2.1, .9, .22, 'sofa', .03), box(0, .36, .28, 2.1, .2, .55, 'sofa', .07)]
    parts += [box(s * .96, -.02, .1, .2, .88, .5, 'sofa', .06) for s in (-1, 1)]
    parts += [box(s * .43, -.08, .29, .85, .72, .17, 'sofa', .05) for s in (-1, 1)]
    for s in (-1, 1):
        pillow = box(s * .62, .17, .46, .42, .14, .40, 'cushion', .06)
        pillow.rotation_euler = (math.radians(-14), 0, math.radians(s * 7))
        parts.append(pillow)
    return parts + [rod(sx * .92, sy * .36, 0, .022, .1, 'wood') for sx in (-1, 1) for sy in (-1, 1)]


def bed():
    parts = [box(0, 0, .12, 1.68, 2.08, .2, 'wood', .02), box(0, 1.05, .1, 1.78, .08, 1.0, 'wood', .03)]
    parts += [box(0, 0, .32, 1.6, 2.0, .22, 'white', .06), box(0, -.33, .36, 1.66, 1.38, .21, 'blanket', .06)]
    parts += [box(0, .41, .545, 1.64, .28, .04, 'linen', .018)]
    parts += [box(s * .4, .74, .53, .66, .42, .15, 'linen', .07) for s in (-1, 1)]
    return parts + [box(sx * .74, sy * .92, 0, .08, .08, .14, 'wood') for sx in (-1, 1) for sy in (-1, 1)]


def chair():
    parts = [box(0, 0, .43, .44, .44, .05, 'sofa', .02), box(0, .2, .55, .42, .03, .36, 'pale', .012)]
    return parts + [rod(sx * .18, sy * .18, 0, .018, .44 if sy < 0 else .88, 'pale') for sx in (-1, 1) for sy in (-1, 1)]


def dining():
    parts = [box(0, 0, .71, 1.5, .85, .04, 'pale', .012)]
    parts += [box(sx * .66, sy * .34, 0, .06, .06, .71, 'pale', .008) for sx in (-1, 1) for sy in (-1, 1)]
    for x in (-.38, .38):
        parts += put(chair(), x, .6) + put(chair(), x, -.6, 180)
    return parts


def plant(height=1.0):
    parts = [rod(0, 0, 0, .15, .32, 'clay', .2), rod(0, 0, .3, .018, height * .5, 'wood')]
    for i in range(26):
        a, up = i * 2.4, .42 + height * (.05 + .024 * i)
        reach = .27 * (1 - i / 40)
        leaf = ball(math.cos(a) * reach, math.sin(a) * reach, up, .17, 'leaf', (1, .34, .06))
        leaf.rotation_euler = (0, math.radians(-28), a)
        parts.append(leaf)
    return parts


def table_lamp(z):
    return [rod(0, 0, z, .07, .02, 'steel'), rod(0, 0, z, .012, .26, 'steel'), rod(0, 0, z + .22, .13, .18, 'lamp', .09)]


def wardrobe(width):
    parts = [box(0, 0, 0, width, .6, 2.3, 'pale', .008)]
    n = round(width / .5)
    for i in range(n):
        x = -width / 2 + width / n * (i + .5)
        parts += [box(x, -.31, .06, width / n - .012, .02, 2.2, 'white', .004), box(x + (.18 if i % 2 == 0 else -.18), -.33, .95, .014, .02, .3, 'steel')]
    return parts


# --- the flat: 10 x 8 metres ---
def wall(along, at, start, end, openings=(), color='wall', top=CEILING, thick=.12):
    """along 'x' runs east, 'y' runs north. openings are (from, to, underside, top)."""
    def piece(a, b, low, high):
        high = min(high, top)
        if b - a > .001 and high - low > .001:
            mid, size = (a + b) / 2, b - a
            box(*((mid, at) if along == 'x' else (at, mid)), low, *((size, thick) if along == 'x' else (thick, size)), high - low, color)
    edge = start
    for a, b, low, high in sorted(openings):
        piece(edge, a, 0, top)
        piece(a, b, 0, low)
        piece(a, b, high, top)
        frame = 'white' if low else 'wood'
        def bar(where, size, underside, height):
            box(*((where, at) if along == 'x' else (at, where)), underside, *((size, thick + .05) if along == 'x' else (thick + .05, size)), height, frame)
        # The side posts stop at the cross bars: two faces in the same place would be drawn black.
        lintel = high <= top
        foot, head = low + .05 if low and lintel else low, high - .05 if lintel else top
        if lintel or not low:
            for side in (a, b):
                bar(side, .05, foot, head - foot)
        if lintel:
            bar((a + b) / 2, b - a + .05, head, .05)
            if low:
                bar((a + b) / 2, b - a + .05, low, .05)
                box(*(((a + b) / 2, at) if along == 'x' else (at, (a + b) / 2)), foot, .04, .04, head - foot, frame)
        edge = b
    piece(edge, end, 0, top)


DOORS = {'kitchen': (1.75, 4.6), 'bedroom': (6.0, 3.6), 'bedroom2': (6.0, 6.3)}


def flat(top=CEILING):
    for x, y, w, d, color in ((3, 4, 6, 8, 'floor'), (8, 4, 4, 8, 'floor')):
        box(x, y, -.1, w, d, .1, color)
    box(1.75, 6.33, 0, 3.38, 3.34, .006, 'tile')
    window = (.9, 2.2)
    wall('x', 0, -.06, 10.06, [(1.4, 4.6, .25, 2.35), (7.1, 9.1, *window)], top=top)
    wall('x', 8, -.06, 10.06, [(.9, 2.6, 1.1, 2.1), (4.0, 5.5, *window), (7.2, 9.0, *window)], top=top)
    wall('y', 0, 0, 8, [(5.5, 6.7, 1.1, 2.1)], top=top)
    wall('y', 10, 0, 8, [(1.3, 2.9, *window)], top=top)
    wall('y', 6, 0, 8, [(3.15, 4.05, 0, 2.1), (5.85, 6.75, 0, 2.1)], top=top)
    wall('x', 4.6, 0, 3.56, [(1.3, 2.2, 0, 2.1)], top=top)
    wall('y', 3.5, 4.66, 8, top=top)
    wall('x', 4.6, 6, 10, top=top)

    # Living and dining
    box(3.0, 2.0, 0, 2.9, 2.0, .015, 'rug', .005)
    put(sofa(), .75, 2.2, 90)
    box(2.35, 2.2, .34, .62, 1.1, .04, 'pale', .012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(2.35 + sx * .26, 2.2 + sy * .48, .0, .045, .045, .34, 'pale')
    box(2.3, 2.35, .38, .2, .28, .03, 'cushion', .004)
    box(5.72, 1.6, .18, .4, 2.0, .34, 'wood', .01)
    box(5.9, 1.6, .85, .04, 1.45, .82, 'black', .008)
    put(plant(1.1), 5.5, .5)
    put(plant(.9), .5, 4.15)
    put(dining(), 4.75, 6.5, 90)
    put(plant(.8), 5.55, 7.6)
    rod(4.75, 6.5, 1.75, .24, .2, 'lamp', .08) if top >= CEILING else None
    rod(4.75, 6.5, 1.95, .006, .85, 'black') if top >= CEILING else None

    # Kitchen: an L along the north and west walls
    box(1.75, 7.62, .1, 3.3, .58, .78, 'navy', .004)
    box(.37, 6.0, .1, .58, 2.66, .78, 'navy', .004)
    box(1.75, 7.6, .88, 3.36, .64, .04, 'stone')
    box(.39, 5.955, .88, .64, 2.65, .04, 'stone')
    for i in range(6):
        box(.9 + i * .5, 7.32, .5, .16, .015, .015, 'steel')
    for i in range(4):
        box(.67, 4.95 + i * .6, .78, .015, .16, .015, 'steel')
    box(1.75, 7.58, .9, .6, .42, .025, 'steel', .01)
    rod(1.75, 7.82, .92, .014, .28, 'steel')
    box(1.75, 7.73, 1.19, .025, .2, .02, 'steel')
    box(.39, 5.5, .915, .5, .58, .012, 'black', .004)
    for sx in (-.11, .11):
        for sy in (-.14, .14):
            rod(.39 + sx, 5.5 + sy, .925, .07, .01, 'steel')
    box(3.13, 5.1, 0, .66, .68, 1.8, 'steel', .02)
    box(2.79, 5.36, .9, .02, .02, .6, 'black')
    if top > 2.2:
        box(.25, 5.2, 1.5, .36, 1.0, .7, 'white', .005)
        box(3.02, 7.79, 1.5, .8, .36, .7, 'white', .005)
    for i, color in enumerate(('clay', 'cushion', 'linen')):
        rod(2.55 + i * .17, 7.72, .92, .055, .15 + .03 * i, color)

    # Main bedroom
    put(bed(), 8.3, 1.15, 180)
    for x in (7.1, 9.5):
        box(x, .33, .12, .45, .4, .4, 'wood', .01)
        put(table_lamp(.52), x, .33)
    put(wardrobe(2.0), 8.85, 4.22)
    box(8.3, 2.1, 0, 2.5, 1.3, .015, 'rug', .005)

    # Second bedroom
    put(bed(), 9.0, 6.9 - .05, 0)
    box(7.75, 7.7, .12, .42, .4, .4, 'wood', .01)
    put(table_lamp(.52), 7.75, 7.7)
    put(wardrobe(1.5), 8.9, 4.98, 180)
    box(6.33, 5.15, .72, .5, .9, .035, 'pale', .008)
    for y in (4.78, 5.52):
        box(6.33, y, 0, .46, .035, .72, 'pale')
    put(chair(), 6.8, 5.15, -90)

    if top < CEILING:
        return
    box(5, 4, CEILING, 10.2, 8.2, .1, 'ceiling')
    for x, y in ((1.5, 1.2), (1.5, 3.4), (4.5, 1.2), (4.5, 3.4), (4.75, 7.3), (1, 5.4), (2.4, 5.4), (1, 7), (2.4, 7), (7, .9), (9, .9), (7, 3.2), (9, 3.2), (7, 5.4), (9, 5.4), (7, 7.2), (9, 7.2)):
        rod(x, y, CEILING - .012, .07, .011, 'steel')
        rod(x, y, CEILING - .016, .055, .005, 'lamp')
    # Curtains, pictures and skirting only matter at eye height.
    for xs, y in (((1.2, 4.8), .14), ((6.95, 9.25), .14), ((7.05, 9.15), 7.86), ((3.85, 5.65), 7.86)):
        for x in xs:
            for i in range(7):
                rod(x + (i - 3) * .055, y, .05, .032, 2.45, 'curtain')
        rod((xs[0] + xs[1]) / 2, y, 0, .012, xs[1] - xs[0] + .6, 'steel').matrix_world = (
            Matrix.Translation(((xs[0] + xs[1]) / 2, y, 2.52)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    for y, z, w, h, color in ((1.75, 1.25, .6, .8, 'art'), (2.55, 1.25, .6, .8, 'navy')):
        box(.08, y, z, .03, w, h, 'black', .004)
        box(.1, y, z + .05, .02, w - .1, h - .1, 'linen')
        ball(.11, y, z + h * .55, .15, color, (.05, 1, 1))
        box(.112, y, z + .14, .004, w - .26, .1, 'blanket')
    box(9.91, 3.7, 1.3, .03, .6, .8, 'black', .004)
    box(9.89, 3.7, 1.35, .02, .5, .7, 'art')


def light_and_surroundings():
    box(5, 4, -3.3, 400, 400, .1, 'grass')
    # Simple blocks stand in for the neighbourhood.
    for i in range(40):
        a, far = i * 2.399, 45 + (i * 37) % 70
        box(5 + math.cos(a) * far, 4 + math.sin(a) * far, -3.2, 8 + i % 7, 8 + i % 5, 5 + (i * 7) % 12, 'city' if i % 3 else 'wall')
        ball(5 + math.cos(a + .3) * (far - 22), 4 + math.sin(a + .3) * (far - 22), -.6, 2.3, 'leaf')
    world = bpy.data.worlds.new('sky')
    bpy.context.scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (.50, .70, 1, 1)
    background.inputs['Strength'].default_value = 1.6

    def lamp(kind, place, energy, **settings):
        data = bpy.data.lights.new(kind, kind)
        data.energy = energy
        for key, value in settings.items():
            setattr(data, key, value)
        obj = bpy.data.objects.new(kind, data)
        obj.location = place
        bpy.context.collection.objects.link(obj)
        return obj
    lamp('SUN', (0, 0, 20), 4, angle=.01, color=(1, .93, .82)).rotation_euler = (math.radians(52), 0, math.radians(28))
    for x, y, w, d, energy in ((3, 2.3, 3, 2.4, 75), (4.75, 6.3, 1.6, 2, 40), (1.75, 6.3, 1.8, 1.8, 48), (8, 2.3, 2.4, 2.4, 55), (8, 6.3, 2.4, 2, 50)):
        soft = lamp('AREA', (x, y, CEILING - .03), energy, shape='RECTANGLE', size=w, size_y=d, color=(1, .95, .88))
        soft.visible_camera = False
        soft.visible_glossy = False


def take_picture(name):
    scene = bpy.context.scene
    data = bpy.data.cameras.new('camera')
    data.type = 'PANO'
    data.clip_start = .05
    holder = data if hasattr(data, 'panorama_type') else data.cycles
    holder.panorama_type = 'EQUIRECTANGULAR'
    camera = bpy.data.objects.new('camera', data)
    camera.location = (*CAMERAS[name], EYE)
    camera.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .08
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 4
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = WIDTH, WIDTH // 2, 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .35
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    picture = Image.open(scene.render.filepath).convert('RGB')
    picture.save(f'{OUT}/{name}.webp', quality=88, method=6)
    os.remove(scene.render.filepath)
    # The thumbnail shows the same direction as the first view in tour.ts.
    yaw = {'living': -84, 'kitchen': -18, 'bedroom': 148, 'bedroom2': 62}[name]
    wide = Image.new('RGB', (WIDTH * 2, WIDTH // 2))
    wide.paste(picture, (0, 0))
    wide.paste(picture, (WIDTH, 0))
    middle = (WIDTH / 2 + yaw / 360 * WIDTH) % WIDTH
    middle += WIDTH if middle < WIDTH * .15 else 0
    box_ = [round(WIDTH * n) for n in (middle / WIDTH - .13, .18, middle / WIDTH + .13, .362)]
    wide.crop(box_).resize((240, 168)).save(f'{OUT}/{name}-small.webp', quality=80)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials.clear()


def export(name, scale=1.0, ar=True):
    """One mesh, standing on the floor. GLB for Android and browsers, USDZ for iPhone."""
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = obj.data.name = name
    xs, ys, zs = zip(*(v.co for v in obj.data.vertices))
    middle = Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, -min(zs)))
    obj.data.transform(Matrix.Scale(scale, 4) @ middle)
    obj.data.update()
    triangles = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print(f'{name}: {triangles} triangles, {len(obj.data.materials)} materials, size {[round(d, 2) for d in obj.dimensions]}')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_texcoords=False, use_selection=True)
    if not ar:
        return
    bpy.ops.wm.usd_export(filepath=f'{OUT}/{name}.usdz', selected_objects_only=True, export_uvmaps=False, convert_orientation=True,
                          export_global_up_selection='Y', export_global_forward_selection='NEGATIVE_Z', root_prim_path='/root',
                          convert_scene_units='METERS', generate_preview_surface=True, export_materials=True)


os.makedirs(OUT, exist_ok=True)
clear()
if PICTURE:
    flat()
    light_and_surroundings()
    take_picture(WHAT)
else:
    flat(top=1.5)
    export('home', 1 / 20, ar=False)  # Only for the floor plan on the screen.
    for name, make in (('sofa', sofa), ('table', dining), ('bed', bed), ('wardrobe', lambda: wardrobe(1.5))):
        clear()
        make()
        export(name)
