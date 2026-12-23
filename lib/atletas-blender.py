# Gera os corpos dos jogadores "Realistas" com o MPFB (MakeHuman Plugin For Blender; código GPL, malhas e texturas CC0).
# Roda no Blender sem janela, com a extensão MPFB instalada e o pacote "makehuman_system_assets_cc0" copiado para a pasta de dados dela:
#   blender -b --python lib/atletas-blender.py -- <direcoes_q.json> <pasta de saída>
# Para cada biótipo (atleta, magro, forte) monta um homem de 25 anos com a malha leve "male1591" (~3 mil triângulos), o esqueleto
# "game_engine" (mesmos nomes de ossos do personagem clássico), olhos leves, sobrancelha e alguns cabelos; põe os braços e as pernas
# na mesma pose em T do personagem clássico (direções em direcoes_q.json) e grava malhas, pesos e juntas em JSON para lib/conv-atletas.js.
# As texturas (pele, olho, sobrancelha, cabelos) saem reduzidas em JPEG/PNG na mesma pasta.
import bpy, sys, os, json
from mathutils import Vector, Matrix
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
DIRS = json.load(open(argv[0]))
SAIDA = argv[1]
os.makedirs(SAIDA, exist_ok=True)
DADOS = LocationService.get_user_data()

BIOTIPOS = [  # mesma altura e proporção (o esqueleto é um só); muda massa muscular e gordura
    ('atleta', {'muscle': 0.8, 'weight': 0.5}),
    ('magro', {'muscle': 0.62, 'weight': 0.3}),
    ('forte', {'muscle': 1.0, 'weight': 0.66}),
]
CABELOS = ['short02', 'short04', 'short03', 'afro01']


def limpar():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)


def humano(fen, com_extras):
    info = HumanService._create_default_human_info_dict()
    info['phenotype'].update({'gender': 1.0, 'age': 0.5, 'height': 0.55, 'proportions': 0.75, 'cupsize': 0.5, 'firmness': 0.5})
    info['phenotype'].update(fen)
    # corpo de jogador de futebol: ombros e peito mais largos que o quadril, coxa e panturrilha fortes, pescoço firme
    alvos = {'torso-vshape-incr': .7, 'measure-shoulder-dist-incr': .6, 'hip-scale-horiz-decr': .45, 'measure-hips-circ-decr': .35, 'torso-muscle-pectoral-incr': .45,
             'torso-muscle-dorsi-incr': .5, 'measure-neck-circ-incr': .45, 'measure-thigh-circ-incr': .3, 'stomach-tone-incr': .5}
    for s in ('l', 'r'):
        alvos.update({s + '-upperarm-muscle-incr': .5, s + '-upperarm-shoulder-muscle-incr': .6, s + '-upperleg-muscle-incr': .55, s + '-lowerleg-muscle-incr': .5})
    info['targets'] = [{'target': k, 'value': v} for k, v in alvos.items()]
    info['rig'] = 'game_engine'
    info['proxy'] = 'male1591/male1591.proxy'
    if com_extras:
        info['eyes'] = 'low-poly/low-poly.mhclo'
        info['eyebrows'] = 'eyebrow006/eyebrow006.mhclo'
    info['skin_material_type'] = 'NONE'
    s = HumanService.get_default_deserialization_settings()
    s['subdiv_levels'] = 0
    s['load_clothes'] = False
    base = HumanService.deserialize_from_dict(info, s)
    if com_extras:
        for c in CABELOS:
            p = os.path.join(DADOS, 'hair', c, c + '.mhclo')
            o = HumanService.add_mhclo_asset(p, base, asset_type='Hair', subdiv_levels=0, material_type='NONE')
            o.name = 'cabelo_' + c
    return base


def pose_t(rig):
    """Gira braços e pernas para as direções da pose em T do personagem clássico; o pé volta a ficar como estava (plano no chão)."""
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='POSE')
    pb = rig.pose.bones

    def mira(nome, alvo):
        bpy.context.view_layer.update()
        b = pb[nome]
        atual = (b.tail - b.head).normalized()
        rot = atual.rotation_difference(Vector(alvo).normalized()).to_matrix().to_4x4()
        h = b.head.copy()
        b.matrix = Matrix.Translation(h) @ rot @ Matrix.Translation(-h) @ b.matrix

    for s in ('l', 'r'):
        pe_rest = pb['foot_' + s].bone.matrix_local.to_3x3()
        for n in ('upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_'):
            mira(n + s, DIRS[n + s])
        bpy.context.view_layer.update()
        f = pb['foot_' + s]
        f.matrix = Matrix.Translation(f.head.copy()) @ pe_rest.to_4x4()
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')


def malha(obj, rig):
    """Malha avaliada (já na pose em T), triângulos, vértices separados por UV, até 4 pesos por vértice (nomes dos ossos)."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    mw = obj.matrix_world
    nm = mw.to_3x3().inverted().transposed()
    grupos = {g.index: g.name for g in obj.vertex_groups}
    ossos = set(b.name for b in rig.data.bones)
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    chave, pos, nor, uv, pes, tri = {}, [], [], [], [], []
    orig = obj.data
    for t in me.loop_triangles:
        ids = []
        for li in t.loops:
            lp = me.loops[li]
            vi = lp.vertex_index
            u = tuple(round(x, 5) for x in uvl[li].uv) if uvl else (0, 0)
            k = (vi, u)
            if k not in chave:
                chave[k] = len(pos)
                v = me.vertices[vi]
                pos.append([round(x, 5) for x in (mw @ v.co)])
                nor.append([round(x, 4) for x in (nm @ v.normal).normalized()])
                uv.append([u[0], 1 - u[1]])
                w = [(grupos[g.group], g.weight) for g in orig.vertices[vi].groups if g.group in grupos and grupos[g.group] in ossos and g.weight > 1e-4]
                w.sort(key=lambda x: -x[1])
                pes.append([[n, round(p, 4)] for n, p in w[:4]])
            ids.append(chave[k])
        tri.append(ids)
    ev.to_mesh_clear()
    return {'pos': pos, 'nor': nor, 'uv': uv, 'pesos': pes, 'tri': tri}


def juntas(rig):
    bpy.context.view_layer.update()
    mw = rig.matrix_world
    out = {}
    for b in rig.pose.bones:
        out[b.name] = {'cabeca': [round(x, 5) for x in (mw @ b.head)], 'cauda': [round(x, 5) for x in (mw @ b.tail)], 'pai': b.parent.name if b.parent else None}
    return out


def textura(origem, destino, lado, alfa=False, qualidade=88, cinza=False, branco=False, plano=0):
    """Reduz a imagem; cinza: só o brilho (o jogo pinta com a cor do cabelo); branco: só o recorte (alfa)."""
    import numpy as np
    img = bpy.data.images.load(origem)
    img.scale(lado, lado)
    if cinza or branco:
        p = np.empty(lado * lado * 4, dtype=np.float32)
        img.pixels.foreach_get(p)
        p = p.reshape(-1, 4)
        l = p[:, :3] @ np.array([.3, .59, .11], dtype=np.float32) if cinza else np.ones(len(p), dtype=np.float32)
        if cinza:
            u = p[:, 3] > .5
            l = np.clip(.3 + .2 * l / max(1e-3, float(l[u].mean() if u.any() else .5)), 0, .85)  # contraste suave: média 0,5
        p[:, 0] = p[:, 1] = p[:, 2] = l
        img.pixels.foreach_set(p.ravel())
    if plano:  # tira as manchas grandes (rosto mais claro que o corpo etc.): fica só o detalhe fino, a cor vem do jogo
        p = np.empty(lado * lado * 4, dtype=np.float32)
        img.pixels.foreach_get(p)
        p = p.reshape(lado, lado, 4)
        k = lado // 16
        b = p[:, :, :3].reshape(lado // k, k, lado // k, k, 3).mean((1, 3))
        b = np.repeat(np.repeat(b, k, 0), k, 1)
        for _ in range(2):  # suaviza os blocos
            b = (b + np.roll(b, k // 2, 0) + np.roll(b, -k // 2, 0) + np.roll(b, k // 2, 1) + np.roll(b, -k // 2, 1)) / 5
        m = p[:, :, :3].reshape(-1, 3).mean(0)
        n = np.clip(p[:, :, :3] / np.maximum(b, 1e-3) * m, 0, 1)
        p[:, :, :3] = n * plano + p[:, :, :3] * (1 - plano)
        img.pixels.foreach_set(p.ravel())
    cena = bpy.context.scene
    st = cena.render.image_settings
    st.file_format = 'PNG' if alfa else 'JPEG'
    st.color_mode = 'RGBA' if alfa else 'RGB'
    if not alfa:
        st.quality = qualidade
    else:
        st.compression = 100
    img.save_render(destino, scene=cena)
    px = np.empty(lado * lado * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    usa = px[:, 3] > 0.5 if alfa else (px[:, :3].sum(1) > 0.06)
    media = px[usa, :3].mean(0).tolist() if usa.any() else [0.5, 0.5, 0.5]
    bpy.data.images.remove(img)
    return media


resultado = {'biotipos': {}, 'extras': {}, 'texturas': {}}
for i, (nome, fen) in enumerate(BIOTIPOS):
    limpar()
    base = humano(fen, i == 0)
    rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    pose_t(rig)
    corpo = [o for o in bpy.data.objects if o.type == 'MESH' and 'male1591' in o.name][0]
    resultado['biotipos'][nome] = malha(corpo, rig)
    if i == 0:
        resultado['juntas'] = juntas(rig)
        for o in bpy.data.objects:
            if o.type != 'MESH' or o is base or o is corpo:
                continue
            k = 'olhos' if 'low-poly' in o.name.lower() else 'sobrancelha' if 'eyebrow' in o.name.lower() else o.name.split('.')[0] if o.name.startswith('cabelo_') else None
            if k:
                resultado['extras'][k] = malha(o, rig)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SAIDA, 'atleta.blend'))
    print('BIOTIPO', nome, len(resultado['biotipos'][nome]['pos']), 'vértices', len(resultado['biotipos'][nome]['tri']), 'triângulos')

T = resultado['texturas']
T['pele'] = textura(os.path.join(DADOS, 'skins', 'young_caucasian_male', 'young_lightskinned_male_diffuse.png'), os.path.join(SAIDA, 'pele.jpg'), 512, plano=.75)
T['olho'] = textura(os.path.join(DADOS, 'eyes', 'materials', 'brown_eye.png'), os.path.join(SAIDA, 'olho.jpg'), 64)
T['sobrancelha'] = textura(os.path.join(DADOS, 'eyebrows', 'eyebrow006', 'eyebrow006.png'), os.path.join(SAIDA, 'sobrancelha.png'), 128, alfa=True, branco=True)
for c in CABELOS:
    pasta = os.path.join(DADOS, 'hair', c)
    difusa = [l.split()[1] for l in open(os.path.join(pasta, c + '.mhmat')) if l.startswith('diffuseTexture')][0]
    T['cabelo_' + c] = textura(os.path.join(pasta, difusa), os.path.join(SAIDA, 'cabelo_' + c + '.png'), 256, alfa=True, cinza=True)
with open(os.path.join(SAIDA, 'atletas.json'), 'w') as f:
    json.dump(resultado, f)
for k, m in resultado['extras'].items():
    print('EXTRA', k, len(m['pos']), 'vértices', len(m['tri']), 'triângulos')
print('TEXTURAS', T)
