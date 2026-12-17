# Bouwsteen bal (5-12): een bol met één textuur in "equirectangular" indeling (lengte- en breedtegraden: links-rechts de hoek rondom,
# boven-onder van noord- naar zuidpool), zoals een wereldkaart. Een nieuwe bal is een spec en een textuur.
#
#   blender -b --factory-startup -P tools/bouwstenen/bal.py -- <spec.json> <textuur.png> <uit.glb>
#
# spec: "naam", "straal" (m), "ruw" (0-1), "sheen" (optioneel: vilt; [gewicht, ruwheid, [r, g, b]]), "segmenten" [rondom, van pool tot pool].
# De bal ligt op de vloer: onderkant op y = 0, midden op x = z = 0. Knopen: <naam> (wortel), "bal" (mesh).
# De textuur: u = hoek rondom (0 bij +x, oplopend naar -z ... in spel-assen: u = atan2(-z, x) / 2pi + 0.5), v = 0 zuidpool, 1 noordpool;
# het textuurscript rekent per pixel dezelfde richting uit (tools/tennisbal/textuur.py: richting(u, v)).
import bpy, bmesh, sys, json, os, math
SPEC, TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
S = json.load(open(SPEC, encoding='utf8'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(x, y, z): return (x, -z, y)
R = S['straal']; NU, NV = S.get('segmenten', [32, 16])

bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
def punt(i, j):
    """i = rondom (0..NU), j = van zuid (0) naar noord (NV)."""
    th = math.pi * (j / NV - 0.5); ph = 2 * math.pi * (i / NU - 0.5)
    x, z = math.cos(th) * math.cos(ph), -math.cos(th) * math.sin(ph); y = math.sin(th)
    return (R * x, R + R * y, R * z)
V = [[bm.verts.new(G(*punt(i, j))) for i in range(NU + 1)] for j in range(NV + 1)]   # naad: kolom 0 en NU liggen op elkaar (los voor de UV)
for j in range(NV):
    for i in range(NU):
        a, b, c, d = V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]
        uvs = [(i / NU, j / NV), ((i + 1) / NU, j / NV), ((i + 1) / NU, (j + 1) / NV), (i / NU, (j + 1) / NV)]
        if j == 0: f = bm.faces.new((a, c, d)); t = [uvs[0], uvs[2], uvs[3]]; t[0] = ((i + 0.5) / NU, 0)
        elif j == NV - 1: f = bm.faces.new((a, b, d)); t = [uvs[0], uvs[1], uvs[3]]; t[2] = ((i + 0.5) / NU, 1)
        else: f = bm.faces.new((a, b, c, d)); t = uvs
        for l, q in zip(f.loops, t): l[uvl].uv = q
        f.smooth = True
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('bal'); bm.to_mesh(me); bm.free()

m = bpy.data.materials.new(S['naam']); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(TEX)); nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = S.get('ruw', 0.8)
if S.get('sheen'): w, rr, kl = S['sheen']; bs.inputs['Sheen Weight'].default_value = w; bs.inputs['Sheen Roughness'].default_value = rr; bs.inputs['Sheen Tint'].default_value = (*kl, 1)
me.materials.append(m)
wortel = bpy.data.objects.new(S['naam'], None); sc.collection.objects.link(wortel)
o = bpy.data.objects.new('bal', me); sc.collection.objects.link(o); o.parent = wortel
bpy.context.view_layer.update()
co = [o.matrix_world @ v.co for v in me.vertices]
print('MAAT %s: diameter %.1f mm (x) %.1f (y) %.1f (hoog), onderkant %.4f | driehoeken %d' % (S['naam'], (max(c.x for c in co) - min(c.x for c in co)) * 1000,
      (max(c.y for c in co) - min(c.y for c in co)) * 1000, (max(c.z for c in co) - min(c.z for c in co)) * 1000, min(c.z for c in co), sum(len(p.vertices) - 2 for p in me.polygons)))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True, export_animations=False, export_extras=False)
print('geschreven', OUT)
