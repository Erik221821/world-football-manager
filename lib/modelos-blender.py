# Modela no Blender (modo script) os objetos do jogo e exporta um .glb leve para cada um.
# Uso: blender -b --factory-startup --python modelos.py -- <pasta de saída>
# Eixos: no Blender Z é para cima; o glTF sai com Y para cima (x igual, y do Blender vira -z).
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
os.makedirs(SAIDA, exist_ok=True)

def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(nome, cor=(0.8, 0.8, 0.8)):
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome)
    m.diffuse_color = (*cor, 1)
    try:
        bs = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if bs: bs.inputs['Base Color'].default_value = (*cor, 1)
    except Exception:
        pass
    return m

class Malha:
    """Junta peças num bmesh só, cada face com o índice do material."""
    def __init__(self, nome):
        self.nome = nome; self.bm = bmesh.new(); self.mats = []
    def im(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def caixa(self, m, c, t, rot=None):
        """caixa de centro c e tamanho t; rot = Matrix 3x3 opcional"""
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        vs = r['verts']; M = Matrix.Diagonal((t[0], t[1], t[2], 1))
        if rot is not None: M = rot.to_4x4() @ M
        M = Matrix.Translation(c) @ M
        bmesh.ops.transform(self.bm, matrix=M, verts=vs)
        self._mat(vs, m)
    def barra(self, m, a, b, esp):
        """viga de seção quadrada de a até b"""
        a = Vector(a); b = Vector(b); d = b - a; L = d.length
        if L < 1e-5: return
        z = d.normalized(); x = Vector((0, 0, 1)) if abs(z.z) < .9 else Vector((1, 0, 0)); x = (x - z * x.dot(z)).normalized(); y = z.cross(x)
        R = Matrix((x, y, z)).transposed()
        self.caixa(m, (a + b) / 2, (esp, esp, L), R)
    def tubo(self, m, a, b, r1, r2=None, seg=8, tampa=True):
        a = Vector(a); b = Vector(b); d = b - a; L = d.length
        r = bmesh.ops.create_cone(self.bm, cap_ends=tampa, cap_tris=False, segments=seg, radius1=r1, radius2=(r1 if r2 is None else r2), depth=L)
        vs = r['verts']; z = d.normalized(); x = Vector((0, 0, 1)) if abs(z.z) < .9 else Vector((1, 0, 0)); x = (x - z * x.dot(z)).normalized(); y = z.cross(x)
        M = Matrix.Translation((a + b) / 2) @ Matrix((x, y, z)).transposed().to_4x4()
        bmesh.ops.transform(self.bm, matrix=M, verts=vs); self._mat(vs, m)
    def _mat(self, vs, m):
        i = self.im(m); s = set(vs)
        for f in self.bm.faces:
            if all(v in s for v in f.verts): f.material_index = i
    def faces(self, m, pts_lista):
        i = self.im(m)
        for pts in pts_lista:
            vs = [self.bm.verts.new(p) for p in pts]; f = self.bm.faces.new(vs); f.material_index = i
    def objeto(self):
        me = bpy.data.meshes.new(self.nome)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        self.bm.to_mesh(me); self.bm.free()
        for m in self.mats: me.materials.append(m)
        ob = bpy.data.objects.new(self.nome, me); bpy.context.scene.collection.objects.link(ob)
        return ob

def loft(mh, secoes, seg, matf, fechar=True):
    """secoes: lista de (x, zc, ry, rz) -> anéis elípticos ao longo de x; matf(x, ang) -> material"""
    bm = mh.bm; aneis = []
    for (x, zc, ry, rz) in secoes:
        an = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            an.append(bm.verts.new((x, math.cos(a) * ry, zc + math.sin(a) * rz)))
        aneis.append(an)
    for i in range(len(aneis) - 1):
        A, B = aneis[i], aneis[i + 1]
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((A[k], A[k2], B[k2], B[k])); f.smooth = True
            c = sum((v.co for v in f.verts), Vector()) / 4
            f.material_index = mh.im(matf(c.x, math.atan2(c.z - secoes[i][1], c.y)))
    if fechar:
        for an, x in ((aneis[0], secoes[0][0]), (aneis[-1], secoes[-1][0])):
            f = bm.faces.new(an); f.material_index = mh.im(matf(x, 1.0))

def exportar(nome):
    caminho = os.path.join(SAIDA, nome + '.glb')
    bpy.ops.export_scene.gltf(filepath=caminho, export_format='GLB', use_selection=False, export_apply=True, export_normals=True, export_texcoords=False, export_materials='EXPORT', export_yup=True)
    print('EXPORTADO', caminho)

# ======================================================================================
# AVIÃO de passageiros (companhia fictícia): nariz em +x, centro da fuselagem a 3,4 m do chão, raio 1,9 m
def aviao():
    limpar(); BR = mat('branco', (.93, .94, .95)); NV = mat('navy', (.08, .16, .35)); AM = mat('amarelo', (.96, .77, .07)); VD = mat('vidro', (.05, .07, .1))
    MT = mat('metal', (.6, .63, .66)); PN = mat('pneu', (.05, .05, .06)); CZ = mat('cinza', (.78, .8, .82)); ES = mat('escuro', (.12, .13, .15))
    Y = 3.4; R = 1.9; mh = Malha('aviao')
    sec = [(15.45, Y - .35, .05, .05), (15.3, Y - .3, .45, .4), (15.0, Y - .22, .85, .78), (14.4, Y - .12, 1.3, 1.22), (13.6, Y - .04, 1.65, 1.6), (12.6, Y, 1.84, 1.82), (11.4, Y, 1.9, 1.9)]
    for x in [9, 6, 3, 0, -3, -6, -9, -12]: sec.append((x, Y, R, R))
    sec += [(-13.6, Y + .08, 1.85, 1.82), (-15.2, Y + .3, 1.62, 1.5), (-17, Y + .62, 1.22, 1.08), (-18.8, Y + .98, .8, .66), (-20.4, Y + 1.32, .42, .34), (-21.4, Y + 1.55, .14, .12)]
    def mf(x, a):
        s = math.sin(a)
        if 13.1 < x < 14.3 and s > .3 and abs(math.cos(a)) < .74: return VD  # para-brisa
        if s < -.42 and -14 < x < 14.2: return NV  # barriga azul
        if x < -20.9: return CZ
        return BR
    loft(mh, sec, 22, mf)
    # janelas dos passageiros e portas (placas finas encostadas na fuselagem)
    for lado in (-1, 1):
        yy = lado * (R + .012)
        for x in [x / 100 for x in range(-1150, 1080, 56)]:
            if abs(x - 9.2) < .6 or abs(x + 12.6) < .6: continue
            mh.faces(VD, [[(x - .14, yy, Y + .42), (x + .14, yy, Y + .42), (x + .14, yy, Y + .78), (x - .14, yy, Y + .78)]])
        for x in (9.2, -12.6):
            mh.faces(CZ, [[(x - .45, yy * 1.002, Y - .75), (x + .45, yy * 1.002, Y - .75), (x + .45, yy * 1.002, Y + .95), (x - .45, yy * 1.002, Y + .95)]])
    # asas: enflechadas, com diedro e winglet
    def asa(lado):
        raiz_le, raiz_te, raiz_y = 2.4, -4.6, lado * 1.4
        ponta_le, ponta_te, ponta_y = -7.4, -9.2, lado * 17.0
        z0, z1 = Y - 1.25, Y - 1.25 + 15.6 * math.tan(math.radians(5))
        def perfil(le, te, y, z, esp):
            c = le - te; return [(le, y, z), (le - c * .12, y, z + esp * .55), (le - c * .45, y, z + esp * .5), (te, y, z + .02), (le - c * .45, y, z - esp * .25), (le - c * .12, y, z - esp * .3)]
        A = perfil(raiz_le, raiz_te, raiz_y, z0, .62); B = perfil(ponta_le, ponta_te, ponta_y, z1, .16)
        bm = mh.bm; va = [bm.verts.new(p) for p in A]; vb = [bm.verts.new(p) for p in B]; n = len(A)
        for k in range(n):
            k2 = (k + 1) % n; f = bm.faces.new((va[k], va[k2], vb[k2], vb[k])); f.material_index = mh.im(CZ if k >= 3 else BR)
        f = bm.faces.new(vb); f.material_index = mh.im(CZ)
        # winglet
        wl = [(ponta_le, ponta_y, z1), (ponta_te, ponta_y, z1), (ponta_te - .9, ponta_y + lado * .35, z1 + 1.9), (ponta_le - 1.6, ponta_y + lado * .35, z1 + 1.9)]
        mh.faces(AM, [wl, list(reversed(wl))])
        # flaps (trilhos) embaixo da asa
        for t in (.3, .55, .78):
            x = raiz_te + (ponta_te - raiz_te) * t; y = raiz_y + (ponta_y - raiz_y) * t; z = z0 + (z1 - z0) * t
            mh.caixa(CZ, (x + .3, y, z - .2), (1.6, .18, .25))
        # motor: nacele, entrada, escape e pilone
        ey = lado * 5.6; ex = 1.2; ez = Y - 2.1
        sec_m = [(ex + 2.0, ez, .86, .86), (ex + 1.85, ez, .95, .95), (ex + 1.0, ez, .98, .98), (ex - .6, ez, .9, .9), (ex - 1.6, ez, .66, .66), (ex - 1.95, ez, .42, .42)]
        bm2 = mh.bm; ane = []
        for (x, zc, ry, rz) in sec_m:
            an = []
            for k in range(18):
                a = 2 * math.pi * k / 18; an.append(bm2.verts.new((x, ey + math.cos(a) * ry, zc + math.sin(a) * rz)))
            ane.append(an)
        for i in range(len(ane) - 1):
            for k in range(18):
                k2 = (k + 1) % 18; f = bm2.faces.new((ane[i][k], ane[i][k2], ane[i + 1][k2], ane[i + 1][k])); f.smooth = True; f.material_index = mh.im(MT if i == 0 else NV)
        f = bm2.faces.new(list(reversed(ane[0]))); f.material_index = mh.im(ES)
        f = bm2.faces.new(ane[-1]); f.material_index = mh.im(ES)
        mh.tubo(MT, (ex - 1.9, ey, ez), (ex - 2.7, ey, ez), .38, .08, 12)
        mh.tubo(MT, (ex + 1.96, ey, ez), (ex + 2.25, ey, ez), .26, .02, 12)  # cone da hélice do fan
        mh.caixa(BR, (ex - .9, ey, ez + 1.0), (2.6, .22, .9))
    asa(1); asa(-1)
    # caixa central das asas (carenagem)
    mh.caixa(CZ, (-1.3, 0, Y - 1.45), (7.5, 2.9, .9))
    # estabilizadores horizontais
    for lado in (-1, 1):
        A = [(-17.2, lado * .5, Y + 1.05), (-20.0, lado * .5, Y + 1.1), (-21.0, lado * 5.9, Y + 1.5), (-19.6, lado * 5.9, Y + 1.5)]
        Bq = [(p[0], p[1], p[2] + .14) for p in A]
        bm = mh.bm; va = [bm.verts.new(p) for p in A]; vb = [bm.verts.new(p) for p in Bq]
        for k in range(4):
            k2 = (k + 1) % 4; f = bm.faces.new((va[k], va[k2], vb[k2], vb[k])); f.material_index = mh.im(BR)
        f = bm.faces.new(va); f.material_index = mh.im(BR); f = bm.faces.new(vb); f.material_index = mh.im(BR)
    # deriva (cauda vertical) amarela com a ponta azul
    def deriva(z0, z1, cor, x0a, x0b, x1a, x1b, esp0, esp1):
        A = [(x0a, -esp0, z0), (x0b, -esp0 * .4, z0), (x0b, esp0 * .4, z0), (x0a, esp0, z0)]
        B = [(x1a, -esp1, z1), (x1b, -esp1 * .4, z1), (x1b, esp1 * .4, z1), (x1a, esp1, z1)]
        bm = mh.bm; va = [bm.verts.new(p) for p in A]; vb = [bm.verts.new(p) for p in B]
        for k in range(4):
            k2 = (k + 1) % 4; f = bm.faces.new((va[k], va[k2], vb[k2], vb[k])); f.material_index = mh.im(cor)
        f = bm.faces.new(vb); f.material_index = mh.im(cor)
    deriva(Y + 1.2, Y + 5.6, AM, -14.6, -20.4, -19.2, -21.9, .24, .14)
    deriva(Y + 5.6, Y + 7.2, NV, -19.2, -21.9, -20.6, -22.5, .14, .09)
    # trem de pouso
    for (x, ys) in ((10.0, (0,)), (-1.2, (-2.6, 2.6))):
        for y in ys:
            mh.tubo(MT, (x, y, 1.9), (x, y, .5), .1, .1, 8)
            for d in ((-.24, .24) if x < 5 else (-.18, .18)):
                mh.tubo(PN, (x, y + d - .1, .5), (x, y + d + .1, .5), .5 if x < 5 else .36, None, 14)
            mh.caixa(CZ, (x, y, 2.0), (.8, .5 if x > 5 else 1.0, .25))
    mh.objeto(); exportar('aviao')

# ======================================================================================
# TORRE DE REFLETORES treliçada: base no chão, 35 m de altura, painel de lâmpadas virado para +x (para o campo)
def torre():
    limpar(); AC = mat('aco', (.55, .58, .62)); LP = mat('lampada', (1, .98, .9)); PA = mat('painel', (.12, .13, .15)); mh = Malha('torre')
    H = 33.0; b0 = 1.5; b1 = .55
    def canto(sx, sy, z): k = z / H; b = b0 + (b1 - b0) * k; return Vector((sx * b, sy * b, z))
    cs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for sx, sy in cs: mh.barra(AC, canto(sx, sy, 0), canto(sx, sy, H), .2)
    niveis = [0, 2.6, 5.4, 8.4, 11.6, 15.0, 18.6, 22.4, 26.4, 30.4, H]
    for i, z in enumerate(niveis):
        for k in range(4):
            a = cs[k]; b = cs[(k + 1) % 4]
            mh.barra(AC, canto(*a, z), canto(*b, z), .1)
            if i + 1 < len(niveis):
                z2 = niveis[i + 1]
                if i % 2 == 0: mh.barra(AC, canto(*a, z), canto(*b, z2), .07)
                else: mh.barra(AC, canto(*b, z), canto(*a, z2), .07)
    # base de concreto
    mh.caixa(PA, (0, 0, .3), (4.2, 4.2, .6))
    # plataforma e painel de refletores (6 x 4), inclinado para baixo
    mh.caixa(AC, (.4, 0, H + .1), (2.6, 9.6, .16))
    for y in (-4.7, 4.7): mh.barra(AC, (-.8, y, H + .2), (-.8, y, H + 1.2), .06)
    mh.barra(AC, (-.8, -4.7, H + 1.2), (-.8, 4.7, H + 1.2), .06)
    inc = math.radians(22); R = Matrix.Rotation(inc, 3, 'Y')
    centro = Vector((1.0, 0, H + 2.6))
    def P(x, y, z): return centro + R @ Vector((x, y, z))
    mh.caixa(PA, P(-.35, 0, 0), (.3, 9.4, 4.3), R)
    for i in range(6):
        for j in range(4):
            y = -3.9 + i * 1.56; z = -1.5 + j * 1.0
            mh.caixa(PA, P(0, y, z), (.42, 1.3, .86), R)
            mh.caixa(LP, P(.22, y, z), (.02, 1.12, .7), R)
    mh.barra(AC, (0, 0, H), P(-.5, 0, -1.2), .25)
    mh.objeto(); exportar('torre')

# ======================================================================================
# BANCO DE RESERVAS coberto: 11,4 m de comprimento ao longo de x, aberto para -y (para o campo); concha de acrílico
def banco():
    limpar(); AC = mat('acrilico', (.7, .8, .86)); ES = mat('estrutura', (.25, .28, .31)); AS = mat('assento', (.8, .1, .1)); PI = mat('piso', (.35, .37, .4)); mh = Malha('banco')
    W = 11.4; n = 14
    # concha: perfil curvo (teto que desce atrás) extrudado em x
    perfil = [(-1.0, 2.15), (-.2, 2.3), (.5, 2.28), (1.0, 2.1), (1.3, 1.7), (1.42, 1.1), (1.45, .2)]
    bm = mh.bm
    for lado_ext in (0,):
        A = [bm.verts.new((-W / 2, y, z)) for y, z in perfil]; B = [bm.verts.new((W / 2, y, z)) for y, z in perfil]
        for k in range(len(perfil) - 1):
            f = bm.faces.new((A[k], A[k + 1], B[k + 1], B[k])); f.material_index = mh.im(AC)
    # laterais de acrílico
    for x in (-W / 2, W / 2):
        pts = [(x, y, z) for y, z in perfil] + [(x, 1.45, 0.2), (x, -1.0, .2)]
        pts = [(x, -1.0, 2.15)] + [(x, y, z) for y, z in perfil[1:]] + [(x, -.6, .2)]
        mh.faces(AC, [pts])
    # moldura metálica: arcos a cada ~1,9 m e viga da frente
    for i in range(7):
        x = -W / 2 + i * W / 6
        for k in range(len(perfil) - 1):
            a = perfil[k]; b = perfil[k + 1]; mh.barra(ES, (x, a[0], a[1] + .02), (x, b[0], b[1] + .02), .07)
    mh.barra(ES, (-W / 2, -1.0, 2.15), (W / 2, -1.0, 2.15), .09)
    # piso
    mh.caixa(PI, (0, .3, .1), (W, 2.6, .2))
    mh.caixa(PI, (0, .95, .32), (W - .2, 1.1, .25))  # degrau da segunda fila
    # cadeiras tipo concha (duas filas)
    for fila, (y0, z0) in enumerate(((-.15, .2), (.85, .45))):
        for i in range(n if fila == 0 else n - 2):
            x = -W / 2 + .55 + i * ((W - 1.1) / (n - 1)) + (.4 if fila else 0)
            mh.caixa(AS, (x, y0, z0 + .42), (.5, .48, .1))           # assento
            mh.caixa(AS, (x, y0 + .27, z0 + .78), (.5, .08, .66), Matrix.Rotation(math.radians(-12), 3, 'X'))  # encosto alto
            mh.caixa(ES, (x, y0, z0 + .2), (.08, .3, .4))
    mh.objeto(); exportar('banco')

aviao(); torre(); banco()
print('PRONTO')
