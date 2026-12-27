/* GRÁFICOS DO MUNDO ABERTO E EFEITOS DE TELA: continua o WF.Graficos de graficos3d.js.
   WF.Graficos.mundo(o)       luz, céu, vidros, asfalto molhado, sombras firmes e níveis de qualidade da cidade → { desenhar, estado, fechar }
   WF.Graficos.agua(o)        mar e piscina com ondas, reflexo do céu, espuma e beira transparente → { malha, quadro(t, hora), fechar }
   WF.Graficos.chuva          chuva ocasional, só visual: .agora (0 a 1), .forcar(0 a 1, ou null para voltar ao sorteio)
   WF.Graficos.tela(r, s, c)  efeitos de tela (brilho, cor de cinema, vinheta e, no Ultra, sombra de contato). Se algo falhar, volta ao desenho direto.
   Níveis: 0 baixa, 1 média, 2 alta, 3 ultra. No automático começa na média, que não tem efeito de tela, e só sobe se sobrar fluidez.
   Tudo é gerado por código. Apagar este arquivo volta ao visual anterior, sem quebrar nada. */
(function (W) {
'use strict';
const T = W.THREE, WF = W.WFM; if (!T || !WF || !WF.Graficos) return;
const G = WF.Graficos, cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const NOMES = ['baixa', 'média', 'alta', 'ultra'], QUAL = [['auto', 'Automática (recomendada)'], ['baixa', 'Baixa (aparelho fraco)'], ['media', 'Média'], ['alta', 'Alta'], ['ultra', 'Ultra (computador forte)']];
const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem espaço */ } };
const celular = () => !!(W.matchMedia && matchMedia('(pointer: coarse)').matches);
G.QUAL = QUAL; G.nivelDe = p => ({ baixa: 0, media: 1, alta: 2, ultra: 3 })[p];
G.seletor = () => { const q = G.pref(); return `<label class="campo">Qualidade dos gráficos<select data-tq>${QUAL.map(([k, t]) => `<option value="${k}" ${k === q ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`; };

// ---------- curva de cor da cidade: realces macios sem lavar as cores das camisas e dos carros ----------
{ const C = T.ShaderChunk, a = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (C.tonemapping_pars_fragment.includes(a)) C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, `vec3 wfmCurva( vec3 x ) { return ( x * ( 2.51 * x + .03 ) ) / ( x * ( 2.43 * x + .59 ) + .14 ); }
vec3 CustomToneMapping( vec3 color ) { color = max( color, vec3( 0. ) ) * toneMappingExposure; float l = dot( color, vec3( .2126, .7152, .0722 ) ), m = wfmCurva( vec3( l ) ).x; vec3 b = color * ( m / max( l, 1e-4 ) ); return saturate( mix( b, wfmCurva( color ), .6 ) ); }`); }

// ---------- ruído que se repete sem emenda (r e g = manchas, b e a = ondinhas) ----------
let ruidoD = null;
function ruido() { // cada tela usa a sua textura; os números são calculados uma vez só
  const N = 256; if (!ruidoD) { ruidoD = new Uint8Array(N * N * 4); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647, campo = p => { const g = new Float32Array(p * p).map(r); return (x, y) => { const a = x * p / N, b = y * p / N, i = a | 0, j = b | 0; let u = a - i, v = b - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i1 = (i + 1) % p, j1 = (j + 1) % p; return (g[j * p + i] * (1 - u) + g[j * p + i1] * u) * (1 - v) + (g[j1 * p + i] * (1 - u) + g[j1 * p + i1] * u) * v; }; };
    const oit = l => { const c = l.map(([p, k]) => [campo(p), k]); return (x, y) => { let t = 0; for (const [f, k] of c) t += f(x, y) * k; return t; }; }, A = oit([[4, .5], [8, .25], [16, .13], [32, .07], [64, .05]]), B = oit([[8, .4], [32, .25], [64, .2], [128, .15]]), O = oit([[8, .5], [16, .28], [32, .14], [64, .08]]), h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = O(x, y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; ruidoD[i] = cl(A(x, y), 0, 1) * 255; ruidoD[i + 1] = cl(B(x, y), 0, 1) * 255; ruidoD[i + 2] = cl(.5 + dx * 5, 0, 1) * 255; ruidoD[i + 3] = cl(.5 + dy * 5, 0, 1) * 255; } }
  const t = new T.DataTexture(ruidoD, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// números que o céu, a água, o chão e os vidros dividem (só existe uma cidade aberta por vez)
const U = { uSol: { value: new T.Vector3(.5, .7, .3) }, uSolCor: { value: new T.Color(1, .95, .85) }, uTopo: { value: new T.Color(.2, .45, .8) }, uMeio: { value: new T.Color(.6, .8, .95) }, uFog: { value: new T.Color(.6, .8, .95) }, uFogD: { value: new T.Vector2(300, 2000) }, uT: { value: 0 }, uMolha: { value: 0 }, uDia: { value: 1 }, uRuido: { value: null }, uBeira: { value: 1e6 }, uOuro: { value: 0 }, uMalha: { value: new T.Vector4(0, 72, 16, 0) } }; // uOuro = fim de tarde; uMalha = começo da cidade, tamanho do quarteirão com a rua, largura da rua e até onde vai
G.U = U;
const DECL = 'uniform vec3 uSol, uSolCor, uTopo, uMeio, uFog; uniform vec2 uFogD; uniform float uT, uMolha, uDia, uBeira, uOuro; uniform vec4 uMalha; uniform sampler2D uRuido;\n';
// verde de grama de verdade (o puro do desenho virava neon no sol) e a distância até o poste mais perto: eles ficam sempre nas esquinas dos quarteirões, então a conta sai de graça
const NATURAL = 'vec3 wfmVerde(vec3 c) { return c * mix(vec3(1.), vec3(1.25, .66, .9), smoothstep(.02, .12, c.g - max(c.r, c.b))); }\nvec2 wfmPoste(vec2 p) { vec2 f = mod(p - uMalha.x + (uMalha.y - uMalha.z) * .5, uMalha.y) - uMalha.y * .5; return (abs(f) - uMalha.z * .5 - 1.) * sign(f); }\nfloat wfmTroca(vec2 p) { vec2 f = abs(mod(p - uMalha.x + (uMalha.y - uMalha.z) * .5, uMalha.y) - uMalha.y * .5), g = smoothstep(vec2(0.), vec2(6.), f) * (1. - smoothstep(vec2(uMalha.y * .5 - 14.), vec2(uMalha.y * .5), f)); return g.x * g.y; }\n'; // wfmTroca apaga aos poucos onde o poste mais perto muda, senão o reflexo acaba num corte reto
G.GLSL = { DECL, NATURAL };
const CEU = 'vec3 wfmCeu(vec3 d) { return mix(uMeio, uTopo, pow(clamp(d.y * 1.6 + .08, 0., 1.), .7)); }\n'; // a cor do céu numa direção: serve de reflexo barato
const TOM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// ---------- chuva ocasional ----------
const Ch = G.chuva = { agora: 0, alvo: 0, forcado: null, forcar(v) { this.forcado = v === null || v === undefined ? null : cl(+v, 0, 1); },
  sorteio(hora, semente) { const b = Math.floor(hora / 3), k = hora / 3 - b; let h = (b * 374761393 + (semente || 7) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = ((h ^ (h >>> 16)) >>> 0) / 4294967296; return h < .12 ? suave(0, .15, k) * (1 - suave(.75, 1, k)) * (.55 + h * 3.6) : 0; }, // mais ou menos uma pancada por dia
  andar(dt, hora, semente) { this.alvo = this.forcado === null ? this.sorteio(hora, semente) : this.forcado; this.agora += cl(this.alvo - this.agora, -dt * .12, dt * .12); if (this.agora < .002 && !this.alvo) this.agora = 0; return this.agora; } };
function gotas(n) { // riscos em volta da câmera; quem anda é a placa de vídeo
  const p = new Float32Array(n * 6), f = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); f[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('ponta', new T.BufferAttribute(f, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uCam: { value: new T.Vector3() }, uQ: { value: 0 }, uOp: { value: 0 }, uLuz: { value: 1 } }, vertexShader: 'attribute float ponta; uniform vec3 uCam; uniform float uQ; varying float vA; const vec3 B = vec3(44., 26., 44.); void main() { vec3 q = position * B; q.y -= uQ; q.x += uQ * .1; vec3 o = uCam - B * vec3(.5, .4, .5); q = mod(q - o, B) + o; float d = distance(q.xz, uCam.xz); vA = smoothstep(1., 4., d) * (1. - smoothstep(14., 22., d)); q += vec3(-.06, .62, 0.) * ponta; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
    fragmentShader: 'uniform float uOp, uLuz; varying float vA; void main() { gl_FragColor = vec4(vec3(.62, .7, .78) * uLuz, vA * uOp);' + TOM + '}' });
  const L = new T.LineSegments(g, m); L.frustumCulled = false; L.visible = false; L.renderOrder = 6; L.userData.n = n; return L;
}

// ---------- água ----------
const AGUA_V = 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const AGUA_F = {
  mar: `float dist = distance(cameraPosition, vP), m0 = (vP.x - uCaixa.x) * uCaixa.y; vec2 q = vP.xz;
  float vai = sin(q.y * .045 + uT * .33) * 1.3 + sin(q.y * .121 - uT * .47) * .7 + sin(uT * .6) * 2.2, m = m0 - 5. - vai; if (m < -.4) discard;
  vec4 a = texture2D(uRuido, q * .055 + uT * vec2(-.021, .009)), b = texture2D(uRuido, q * .021 + uT * vec2(-.009, -.006)), e = texture2D(uRuido, q * .0043 + uT * .0011);
  float f = mix(1., .16, smoothstep(30., 650., dist)); vec2 on = ((a.ba - .5) * .9 + (b.ba - .5) * 1.1) * f + (e.ba - .5) * .5; vec3 N = normalize(vec3(-on.x, 1.35, -on.y)), V = normalize(cameraPosition - vP), R = reflect(-V, N); R.y = abs(R.y);
  vec3 Rc = normalize(vec3(R.x, R.y * .75 + .3, R.z)); float fr = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec3 raso = mix(uCor, vec3(.16, .62, .6), .62), agua = mix(raso, uCor * .62, smoothstep(2., 70., m + (e.r - .5) * 40.)) * (.8 + .4 * b.r);
  vec3 c = mix(agua * (.055 + uDia * .95), wfmCeu(Rc), fr * .72);
  c += uSolCor * (pow(max(dot(R, uSol), 0.), 320.) * 7. + pow(max(dot(R, uSol), 0.), 40.) * .22) * mix(.35, 1., uDia);
  float faixa = fract(m / 17. + uT * .06 + (e.g - .5) * .9), crista = smoothstep(.8, .97, faixa) * (1. - smoothstep(.97, 1., faixa)) * (1. - smoothstep(14., 52., m)) * smoothstep(.34, .6, a.g + b.r * .3), beira = (1. - smoothstep(.2, 2.6, m)) * (.55 + .45 * smoothstep(.35, .55, a.g)), espuma = clamp(beira + crista * .8, 0., 1.);
  c = mix(c, vec3(.92, .96, .98) * (.1 + uDia * .95), espuma); float al = max(mix(.42, 1., smoothstep(0., 13., m)), espuma * .95) * smoothstep(-.4, .5, m);`,
  piscina: `vec2 q = vP.xz; vec4 a = texture2D(uRuido, q * .09 + uT * vec2(.02, .013)), b = texture2D(uRuido, q * .13 - uT * vec2(.017, .022)); vec2 on = (a.ba + b.ba - 1.) * .32; vec3 N = normalize(vec3(-on.x, 1., -on.y)), V = normalize(cameraPosition - vP), R = reflect(-V, N); R.y = abs(R.y);
  vec2 az = abs(fract((q + on * .5) * 1.6) - .5); float junta = smoothstep(.44, .49, max(az.x, az.y)), luz = pow(1. - abs(a.r - b.r) * 3.2, 6.) * .5, fr = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec2 k = abs(q - uCaixa.xy) / uCaixa.zw; float borda = smoothstep(.86, 1., max(k.x, k.y));
  vec3 c = mix(mix(uCor, uCor * 1.35 + .05, junta * .5) * (.16 + uDia * .9) + vec3(.7, .95, 1.) * max(luz, 0.) * (.08 + uDia * .45), wfmCeu(R), fr) + vec3(.02, .3, .36) * (1. - uDia) * .55; c += uSolCor * pow(max(dot(R, uSol), 0.), 240.) * 5. * uDia; c += borda * .1 * uDia; float al = .93;`
};
G.agua = function (o) { // x, z = centro; w, d = tamanho; mar: a praia fica do lado de x menor (ou lado: -1 para o outro lado)
  const mar = o.tipo !== 'piscina', lado = o.lado === -1 ? -1 : 1, g = new T.PlaneGeometry(o.w, o.d); g.rotateX(-Math.PI / 2); if (!U.uRuido.value) U.uRuido.value = ruido();
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: mar, fog: false, uniforms: { ...U, uCor: { value: new T.Color(o.cor || (mar ? '#1f7fa8' : '#3fc4e0')) }, uCaixa: { value: mar ? new T.Vector4(o.x - lado * o.w / 2, lado, 0, 0) : new T.Vector4(o.x, o.z, o.w / 2, o.d / 2) } }, vertexShader: AGUA_V,
    fragmentShader: DECL + 'uniform vec3 uCor; uniform vec4 uCaixa; varying vec3 vP;\n' + CEU + 'void main() { ' + AGUA_F[mar ? 'mar' : 'piscina'] + '\n  c = mix(c, uFog, smoothstep(uFogD.x, uFogD.y, distance(cameraPosition, vP))); gl_FragColor = vec4(c, al);' + TOM + '}' });
  const malha = new T.Mesh(g, m); malha.position.set(o.x, o.y === undefined ? .25 : o.y, o.z); malha.renderOrder = -4; // antes dos outros transparentes, para as luzes somarem por cima
  return { malha, quadro(t, hora) { if (vivoM) return; U.uT.value = t; if (hora !== undefined && WF.MundoAberto && WF.MundoAberto.luz) U.uDia.value = WF.MundoAberto.luz(hora); }, fechar() { g.dispose(); m.dispose(); malha.removeFromParent(); } };
};

// ---------- materiais da cidade: detalhe no chão, chão molhado, vidro que reflete o céu ----------
const VERT_D = 'varying vec3 vWp, vWn;\n', VERT = '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;\n#endif\n vWp = (modelMatrix * wq).xyz; vWn = normalize(mat3(modelMatrix) * wn); }';
const PARTES = {
  chao: { cor: `{ float r1 = texture2D(uRuido, vWp.xz * .31).g, r2 = texture2D(uRuido, vWp.xz * .017).r, r3 = texture2D(uRuido, mat2(.8, .6, -.6, .8) * vWp.xz * .43).g; vec3 b = diffuseColor.rgb; float l0 = dot(b, vec3(.333)), as = (1. - smoothstep(.13, .22, l0)) * (1. - smoothstep(.02, .05, max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b))));
    b = mix(b, vec3(.128, .128, .131), as * .62); b *= mix(1., (.7 + .56 * r3) * (.8 + .42 * smoothstep(.36, .62, r2)), as); // asfalto: brita miúda e trechos mais novos ou mais gastos, sem os remendos pretos
    diffuseColor.rgb = wfmVerde(b) * (.84 + .32 * r1) * (.86 + .28 * r2); }`,
    fim: `if (uMolha > .01) { vec4 rp = texture2D(uRuido, vWp.xz * .043); vec3 V = normalize(cameraPosition - vWp); float asf = 1. - smoothstep(.12, .3, dot(sampledDiffuseColor.rgb, vec3(.333))), poca = smoothstep(.5, .57, rp.r + (texture2D(uRuido, vWp.xz * .37).r - .5) * .16) * asf, on = (texture2D(uRuido, vWp.xz * .4 + uT * .15).b - .5) * .25; vec3 R = reflect(-V, normalize(vec3(on, 1., on))); float fr = .03 + .97 * pow(1. - max(V.y, 0.), 4.);
  outgoingLight *= 1. - uMolha * mix(.22, .42, asf); outgoingLight = mix(outgoingLight, wfmCeu(R), uMolha * fr * mix(.28, .92, poca)); outgoingLight += uSolCor * pow(max(dot(R, uSol), 0.), 90.) * uMolha * (.3 + poca) * uDia;
  float nt = (1. - smoothstep(.08, .6, uDia)) * (1. - smoothstep(uMalha.w - 10., uMalha.w + 6., max(abs(vWp.x), abs(vWp.z)))); if (nt > .01) { float ry = max(V.y, .035); vec2 w = -normalize(V.xz), Q = vWp.xz + w * (8. / ry) * sqrt(max(1. - ry * ry, 0.)) + (texture2D(uRuido, vWp.xz * .5 + uT * .12).ba - .5) * 1.6, D = wfmPoste(Q); float ao = dot(D, w), at = D.x * w.y - D.y * w.x, la = .45 + .3 / ry, lo = 2.5 + .75 / (ry * ry);
  outgoingLight += vec3(1., .66, .33) * exp(-at * at / (la * la) - ao * ao / (lo * lo)) * smoothstep(.035, .1, V.y) * nt * uMolha * asf * wfmTroca(Q) * (.35 + .9 * poca); } }` }, // de noite, cada poste risca o asfalto molhado
  verde: { cor: `{ float r1 = texture2D(uRuido, vWp.xz * .19).g, r2 = texture2D(uRuido, vWp.xz * .009).r, r3 = texture2D(uRuido, vWp.xz * .9).g; diffuseColor.rgb *= (.72 + .56 * r1) * (.72 + .56 * r2) * (.8 + .4 * r3) * mix(vec3(1.), vec3(1.16, 1., .78), smoothstep(.35, .7, r2)); diffuseColor.rgb = wfmVerde(diffuseColor.rgb); }`, fim: 'outgoingLight *= 1. - .22 * uMolha;' },
  areia: { cor: `{ float r1 = texture2D(uRuido, vWp.xz * .9).g, r2 = texture2D(uRuido, vWp.xz * .035).r, r3 = texture2D(uRuido, vec2(vWp.x * .11, vWp.z * .025)).r, md = smoothstep(uBeira - 5., uBeira + 5., vWp.x + (r2 - .5) * 7.); vec2 du = texture2D(uRuido, vec2(vWp.x * .3 + r3 * .5, vWp.z * .085)).ba - .5, pe = texture2D(uRuido, vWp.xz * .42).ba - .5; float rel = dot(du * 1.5 + pe * .9, normalize(uSol.xz + 1e-3)) * (.55 + uSol.y * .45);
    diffuseColor.rgb *= vec3(1.07, 1.0, .9) * (.94 + .12 * r1) * (.93 + .14 * r2) * (1. + clamp(rel * .6, -.2, .2) * (1. - .85 * md)); // ondinhas do vento e pegadas, iluminadas pelo sol: nada de manchas escuras
    diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .56, .52), max(md, uMolha * .8)); }`, fim: '' },
  vidro: { cor: `float jan = 1. - smoothstep(.42, .72, dot(sampledDiffuseColor.rgb, vec3(.333))); if (vWn.y > .7) { jan = 0.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4), .8) * (.75 + .5 * texture2D(uRuido, vWp.xz * .11).r); } else { diffuseColor.rgb *= mix(.55, 1., smoothstep(-.5, 5., vWp.y)) * (.9 + .2 * texture2D(uRuido, vec2(vWp.x + vWp.z, vWp.y) * .035).r); diffuseColor.rgb *= 1. - jan * .45; }`,
    fim: `if (jan > .01) { vec3 V = normalize(cameraPosition - vWp), R = reflect(-V, normalize(vWn)); float fr = .3 + .7 * pow(1. - max(dot(V, normalize(vWn)), 0.), 4.); vec3 cr = wfmCeu(abs(R.y) < .02 ? vec3(R.x, .02, R.z) : R); if (R.y < 0.) cr = mix(uMeio * .45, cr, .25); cr *= .8 + .4 * texture2D(uRuido, (R.xz / (abs(R.y) + .35)) * .21).r; outgoingLight += (cr * fr * .8 + uSolCor * pow(max(dot(R, uSol), 0.), 180.) * 3.) * jan * mix(.4, 1., uDia); } if (vWn.y > .7) outgoingLight -= totalEmissiveRadiance;` }
};
function vestir(m, tipo) { // acrescenta o efeito ao material pronto, sem mudar as cores nem os desenhos dele
  if (!m || m.userData.wfmG || !m.isMeshLambertMaterial || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || ((tipo === 'chao' || tipo === 'vidro') && !m.map)) return false; const p = PARTES[tipo]; m.userData.wfmG = tipo;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = VERT_D + s.vertexShader.replace('#include <project_vertex>', VERT); s.fragmentShader = DECL + VERT_D + NATURAL + CEU + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + p.cor).replace('#include <opaque_fragment>', p.fim + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'wfm-' + tipo; m.needsUpdate = true; return true;
}
G.vestir = vestir;

// ---------- marcadores dos lugares: o anel cheio e a coluna chapada viram um aro fino que respira e uma luz que some para cima ----------
const MARCA_V = 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', MARCA_F = {
  aro: 'uniform vec3 cor; uniform float uT; varying vec3 vL; void main() { float r = length(vL.xy) / 2.6, a = atan(vL.y, vL.x), fio = smoothstep(.86, .9, r) * (1. - smoothstep(.95, .985, r)), tr = smoothstep(.1, .3, abs(fract(a * 1.2732 + uT * .22) - .5)), on = fract(uT * .45), o2 = exp(-pow((r - on * .86) * 13., 2.)) * (1. - on); gl_FragColor = vec4(cor, fio * (.35 + .6 * tr) + o2 * .3 + .07 * step(r, .9));',
  luz: 'uniform vec3 cor; uniform float uT; varying vec3 vL; void main() { float k = clamp(vL.y / 26. + .5, 0., 1.); gl_FragColor = vec4(cor, .3 * pow(1. - k, 2.4));' };
function marcadores(s, g) { const M = {}, mat = (t, cor) => { const k = t + cor.getHexString(); return M[k] || (M[k] = g(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: { cor: { value: cor.clone() }, uT: U.uT }, vertexShader: MARCA_V, fragmentShader: MARCA_F[t] + TOM + '}' }))); }; let disco = null;
  for (const x of s.children) { const a = x.isGroup && x.children[0], q = a && a.geometry && a.geometry.type === 'RingGeometry' && a.geometry.parameters; if (!q || q.innerRadius < 2 || q.outerRadius > 3.5 || !a.material.color) continue; const c = a.material.color, f = x.children[1]; a.geometry = disco || (disco = g(new T.CircleGeometry(2.6, 40))); a.material = mat('aro', c); if (f && f.geometry && f.geometry.type === 'CylinderGeometry') f.material = mat('luz', c); } }

// ---------- efeitos de tela ----------
const QUADV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
class Tela {
  constructor(r, s, cam) { Object.assign(this, { r, s, cam, ok: true, testou: 0, ao: false, forca: .5, corte: 1, vinheta: .2, tamP: new T.Vector2() });
    const gl = r.getContext(), x = r.extensions; if (!r.capabilities.isWebGL2 || !(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float'))) { this.ok = false; return; } this.gl = gl;
    this.sq = new T.Scene(); this.cq = new T.Camera(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sq.add(this.quad);
    const M = (f, u, o) => new T.ShaderMaterial({ uniforms: u, vertexShader: QUADV, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o }), t = () => ({ value: null });
    this.mCorte = M('uniform sampler2D a; uniform vec2 px; uniform float corte, expo; varying vec2 vUv; vec3 p(vec2 d) { vec3 c = min(texture2D(a, vUv + d * px).rgb * expo, vec3(12.)); return c / (1. + max(c.r, max(c.g, c.b)) * .25); } void main() { vec3 c = (p(vec2(-1.)) + p(vec2(1., -1.)) + p(vec2(-1., 1.)) + p(vec2(1.))) * .25; c = c / max(1. - max(c.r, max(c.g, c.b)) * .25, .05); float l = max(c.r, max(c.g, c.b)), k = max(l - corte, 0.); gl_FragColor = vec4(c * (k / (k + .6)) * step(0., l), 1.); }', { a: t(), px: { value: new T.Vector2() }, corte: { value: 1 }, expo: { value: 1 } });
    this.mDesce = M('uniform sampler2D a; uniform vec2 px; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(a, vUv).rgb * .5 + (texture2D(a, vUv + px).rgb + texture2D(a, vUv - px).rgb + texture2D(a, vUv + vec2(px.x, -px.y)).rgb + texture2D(a, vUv + vec2(-px.x, px.y)).rgb) * .125, 1.); }', { a: t(), px: { value: new T.Vector2() } });
    this.mSobe = M('uniform sampler2D a; uniform vec2 px; varying vec2 vUv; void main() { vec3 c = (texture2D(a, vUv + px).rgb + texture2D(a, vUv - px).rgb + texture2D(a, vUv + vec2(px.x, -px.y)).rgb + texture2D(a, vUv + vec2(-px.x, px.y)).rgb) / 6. + (texture2D(a, vUv + vec2(px.x * 2., 0.)).rgb + texture2D(a, vUv - vec2(px.x * 2., 0.)).rgb + texture2D(a, vUv + vec2(0., px.y * 2.)).rgb + texture2D(a, vUv - vec2(0., px.y * 2.)).rgb) / 12.; gl_FragColor = vec4(c, 1.); }', { a: t(), px: { value: new T.Vector2() } }, { blending: T.AdditiveBlending, transparent: true });
    this.mAo = M(`uniform sampler2D z; uniform vec2 px; uniform vec4 pj; varying vec2 vUv; float prof(vec2 u) { float d = texture2D(z, u).r; return pj.x * pj.y / (pj.y - d * (pj.y - pj.x)); } vec3 pos(vec2 u) { u = (floor(u / px + .25) + .5) * px; float d = prof(u); return vec3((u * 2. - 1.) * pj.zw * d, -d); }
      void main() { vec3 p = pos(vUv); if (-p.z > 90.) { gl_FragColor = vec4(1.); return; } vec3 ex = pos(vUv + vec2(px.x, 0.)) - p, e2 = p - pos(vUv - vec2(px.x, 0.)), ey = pos(vUv + vec2(0., px.y)) - p, e3 = p - pos(vUv - vec2(0., px.y)); vec3 n = normalize(cross(abs(ex.z) < abs(e2.z) ? ex : e2, abs(ey.z) < abs(e3.z) ? ey : e3));
      float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, raio = 1.1, o = 0.; vec2 esc = raio / (pj.zw * 2. * -p.z); for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., a = g + float(i) * 2.39996; vec3 v = pos(vUv + vec2(cos(a), sin(a)) * esc * k) - p; float d = length(v); o += max(dot(v / max(d, 1e-4), n) - .12, 0.) * (1. - smoothstep(raio * .6, raio * 1.6, d)); }
      gl_FragColor = vec4(vec3(mix(clamp(1. - o / 12. * 2.3, 0., 1.), 1., smoothstep(50., 90., -p.z))), 1.); }`, { z: t(), px: { value: new T.Vector2() }, pj: { value: new T.Vector4() } });
    this.mFim = M(`uniform sampler2D a, b, o; uniform float forca, vinheta, temAo; uniform vec2 pxo; varying vec2 vUv; void main() { vec3 c = texture2D(a, vUv).rgb; if (temAo > .5) { float k = (texture2D(o, vUv + pxo).r + texture2D(o, vUv - pxo).r + texture2D(o, vUv + vec2(pxo.x, -pxo.y)).r + texture2D(o, vUv + vec2(-pxo.x, pxo.y)).r) * .25; c *= mix(1., k, .85); } c += texture2D(b, vUv).rgb * forca; gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 k = gl_FragColor.rgb; float l = dot(k, vec3(.299, .587, .114)); k = mix(vec3(l), k, 1.06); k = mix(k, k * k * (3. - 2. * k), .16); k += (vec3(.008, .004, -.008) * l + vec3(-.006, 0., .01) * (1. - l)); vec2 q = vUv - .5; k *= 1. - vinheta * smoothstep(.12, .62, dot(q, q) * 1.5);
      k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(clamp(k, 0., 1.), 1.); }`, { a: t(), b: t(), o: t(), forca: { value: .5 }, vinheta: { value: .2 }, temAo: { value: 0 }, pxo: { value: new T.Vector2() } }, { toneMapped: true });
    this.alvos = []; }
  medir() { const v = this.r.getDrawingBufferSize(this.tamP), w = Math.max(8, v.x), h = Math.max(8, v.y); if (this.rt && this.rt.width === w && this.rt.height === h && !!this.rt.depthTexture === this.ao) return; this.soltar();
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: 4 }); if (this.ao) { this.rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.rtAo = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); }
    for (let k = 4; k <= 32; k *= 2) this.alvos.push(new T.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), o)); }
  soltar() { if (this.rt) { if (this.rt.depthTexture) this.rt.depthTexture.dispose(); this.rt.dispose(); } if (this.rtAo) this.rtAo.dispose(); this.rt = this.rtAo = null; for (const a of this.alvos || []) a.dispose(); this.alvos = []; }
  passe(m, alvo) { this.quad.material = m; this.r.setRenderTarget(alvo); this.r.render(this.sq, this.cq); }
  desenhar() { // devolve false quando não deu: quem chamou desenha direto
    if (!this.ok) return false; const r = this.r, info = r.info.autoReset, ac = r.autoClear;
    try { this.medir(); r.setRenderTarget(this.rt); r.render(this.s, this.cam); r.info.autoReset = false; const A = this.alvos, c = this.cam;
      if (this.ao) { const u = this.mAo.uniforms, h = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1); u.z.value = this.rt.depthTexture; u.px.value.set(1 / this.rt.width, 1 / this.rt.height); u.pj.value.set(c.near, c.far, h * c.aspect, h); this.passe(this.mAo, this.rtAo); }
      let u = this.mCorte.uniforms; u.a.value = this.rt.texture; u.px.value.set(1 / this.rt.width, 1 / this.rt.height); u.corte.value = this.corte; u.expo.value = r.toneMappingExposure; this.passe(this.mCorte, A[0]);
      u = this.mDesce.uniforms; for (let i = 1; i < A.length; i++) { u.a.value = A[i - 1].texture; u.px.value.set(1 / A[i - 1].width, 1 / A[i - 1].height); this.passe(this.mDesce, A[i]); }
      u = this.mSobe.uniforms; r.autoClear = false; for (let i = A.length - 1; i > 0; i--) { u.a.value = A[i].texture; u.px.value.set(1 / A[i].width, 1 / A[i].height); this.passe(this.mSobe, A[i - 1]); } r.autoClear = ac;
      u = this.mFim.uniforms; u.a.value = this.rt.texture; u.b.value = A[0].texture; u.o.value = this.ao ? this.rtAo.texture : null; if (this.ao) u.pxo.value.set(.9 / this.rtAo.width, .9 / this.rtAo.height); u.temAo.value = this.ao ? 1 : 0; u.forca.value = this.forca * .25 / Math.max(.2, r.toneMappingExposure); u.vinheta.value = this.vinheta; this.passe(this.mFim, null);
      if (this.testou < 3) this.testar(); }
    catch (e) { console.warn('Efeitos de tela desligados:', e); this.ok = false; }
    r.info.autoReset = info; r.autoClear = ac; r.setRenderTarget(null); if (!this.ok) this.soltar(); return this.ok; }
  testar() { // nos primeiros quadros confere se a placa aceitou tudo; senão, desenho direto para não ficar tela preta
    this.testou++; const gl = this.gl, r = this.r; r.setRenderTarget(this.rt); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.ok = false; r.setRenderTarget(this.alvos[0]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.ok = false; r.setRenderTarget(null);
    if (this.testou === 1) for (const p of r.info.programs || []) if (p.type === 'ShaderMaterial' && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) { this.ok = false; console.warn('Efeitos de tela: programa recusado', gl.getProgramInfoLog(p.program)); }
    const e = gl.getError(); if (e && e !== gl.CONTEXT_LOST_WEBGL) { this.ok = false; console.warn('Efeitos de tela: erro do WebGL', e); } }
  aquecer(fim) { // prepara os materiais para o alvo dos efeitos antes de ligar, sem travar o jogo
    if (!this.ok) return fim(false); const r = this.r; try { this.medir(); for (const m of [this.mCorte, this.mDesce, this.mSobe, this.mAo, this.mFim]) { this.quad.material = m; r.setRenderTarget(m === this.mFim ? null : this.alvos[0]); r.compile(this.sq, this.cq); } r.setRenderTarget(null); if (r.liso && r.liso.preparar) return void WF.Liso.preparar(r, this.s, this.cam, this.rt).then(fim); /* aos poucos, com o jogo andando: esperar pelo compileAsync não bastava, porque o quadro seguinte trocava o programa e ele achava que já estava pronto */ r.setRenderTarget(this.rt); const p = r.compileAsync ? r.compileAsync(this.s, this.cam) : null; r.setRenderTarget(null); if (!p) return fim(true); let foi = false; const ja = () => { if (!foi) { foi = true; fim(true); } }; p.then(ja, ja); setTimeout(ja, 6000); } catch (e) { r.setRenderTarget(null); fim(true); } }
  fechar() { this.soltar(); if (this.quad) { this.quad.geometry.dispose(); for (const k of ['mCorte', 'mDesce', 'mSobe', 'mAo', 'mFim']) this[k].dispose(); } this.ok = false; }
}
G.tela = (r, s, cam) => new Tela(r, s, cam);

// ---------- céu ----------
const CEU_F = DECL + `uniform vec3 topo, meio, nCima, nBaixo; uniform float nuv, halo; varying vec3 p; void main() { vec3 d = normalize(p); float k = clamp(d.y * 1.6 + .08, 0., 1.), s = max(dot(d, uSol), 0.); vec3 c = mix(meio, topo, pow(k, .7)); c = mix(c, uFog, exp(-max(d.y, 0.) * 16.) * .8);
  c += uSolCor * uDia * (pow(s, 6.) * .1 + pow(s, 90.) * .3) * halo; { float ld = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSol.xz + 1e-4)), bx = exp(-max(d.y, 0.) * mix(5., 2.7, ld)) * uOuro; c = mix(c, mix(vec3(.93, .42, .5), vec3(1.25, .5, .13), ld), bx * mix(.42, .85, ld)); } // fim de tarde: laranja do lado do sol e rosa do lado de lá
  if (nuv > .01 && d.y > .015) { vec2 q = d.xz / (d.y + .16); float n1 = texture2D(uRuido, q * .085 + uT * .0007).r, n = n1 * .62 + texture2D(uRuido, q * .27 + uT * .0011).r * .26 + texture2D(uRuido, q * .8).g * .15, n2 = texture2D(uRuido, q * .085 + uT * .0007 + uSol.xz * .022).r; float cob = smoothstep(mix(.5, .3, uMolha), mix(.69, .5, uMolha), n) * smoothstep(.015, .17, d.y) * nuv; vec3 cn = mix(nBaixo, nCima, clamp((n1 - n2) * 5. + .72 - (n - .55) * 1.1, 0., 1.)); cn = mix(cn, vec3(1.2, .55, .3), uOuro * .5 * pow(.5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSol.xz + 1e-4)), 3.)); cn += uSolCor * uDia * pow(s, 14.) * .35 * (1. - cob); c = mix(c, cn, cob * .94); c += uSolCor * uDia * smoothstep(.99955, .99985, s) * 14. * (1. - cob); } else c += uSolCor * uDia * smoothstep(.99955, .99985, s) * 14.;
  gl_FragColor = vec4(c, 1.);` + TOM + '}';

// ---------- a cidade ----------
let vivoM = null;
const PASSOS = [[0, .8], [0, 1], [1, .8], [1, 1], [2, 1]]; // degraus do automático: nível e resolução
G.mundo = function (o) {
  const { r, s, cam, sol, hemi, ceu, ceuMat, nuvens, disco, grama, chaoMats, janMats, E } = o, lixo = [], g = x => { lixo.push(x); return x; }, dpr = W.devicePixelRatio || 1;
  if (vivoM) vivoM.fechar(); U.uRuido.value = U.uRuido.value || ruido();
  r.toneMapping = T.CustomToneMapping; r.debug.checkShaderErrors = false;
  const gl = r.getContext(), dx = gl.getExtension('WEBGL_debug_renderer_info'); let placa = ''; try { placa = String(gl.getParameter(dx ? dx.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* alguns navegadores escondem */ }
  const soft = /swiftshader|llvmpipe|basic render|software/i.test(placa);
  // céu novo no mesmo domo: desenhado por último entre os sólidos, só onde sobrou tela
  const ceuM = g(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...U, topo: ceuMat.uniforms.topo, meio: ceuMat.uniforms.meio, nCima: { value: new T.Color() }, nBaixo: { value: new T.Color() }, nuv: { value: 1 }, halo: { value: 1 } }, vertexShader: ceuMat.vertexShader, fragmentShader: CEU_F }));
  ceu.material = ceuM; ceu.renderOrder = 5; ceu.frustumCulled = false; if (grama) { grama.renderOrder = 4; vestir(grama.material, 'verde'); }
  for (const m of chaoMats || []) vestir(m, 'chao'); for (const m of janMats || []) if (m.emissiveMap) vestir(m, 'vidro');
  for (const x of s.children) if (x.isMesh && !x.isInstancedMesh && x.material && x.material.map && x.material.map.wrapS === T.RepeatWrapping && x.material.side === T.DoubleSide && Math.abs(x.position.y - .07) < .001) vestir(x.material, 'chao'); // a via expressa
  for (const x of s.children) { const q = x.isMesh && x.geometry.parameters; if (q && q.width === 120 && q.height === 3000 && x.material.isMeshLambertMaterial) { U.uBeira.value = x.position.x + 40; x.receiveShadow = true; vestir(x.material, 'areia'); } } // a praia
  for (const x of s.children) { const q = x.isMesh && x.geometry.parameters; if (q && (q.widthSegments === 50 && q.heightSegments === 50 || q.radialSegments === 7 && q.height > 25) && x.material.isMeshLambertMaterial) vestir(x.material, 'verde'); } // o morro verde e as montanhas
  marcadores(s, g); { const A = WF.MundoAberto; if (A && A.rc && A.FIM) U.uMalha.value.set(A.INI, A.rc(1) - A.rc(0), (A.rc(0) - A.INI) * 2, A.FIM); }
  const chuva = gotas(celular() ? 500 : 1100); s.add(chuva); const tela = new Tela(r, s, cam);
  // reflexo do céu nos carros: um cubo pequeno, refeito quando a hora muda
  let cubo = null, cena = null, espelhos = [], horaCubo = -9, tEsp = 0;
  const refletir = hora => { if (!cubo) { cubo = g(new T.WebGLCubeRenderTarget(64, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })); cena = new T.Scene(); const chao = new T.Mesh(g(new T.CircleGeometry(90, 24).rotateX(-Math.PI / 2)), g(new T.MeshBasicMaterial({ color: 0x55585c }))); chao.position.y = -8; const dm = new T.Mesh(ceu.geometry, ceuM), cc = new T.CubeCamera(1, 3000, cubo); cena.add(dm, chao); cena.userData = { cc, chao }; }
    if (Math.abs(hora - horaCubo) < .2) return; horaCubo = hora; cena.userData.chao.material.color.setRGB(.13, .135, .14).multiplyScalar(.12 + .9 * U.uDia.value); cena.userData.cc.update(r, cena); };
  const acharEspelhos = () => { espelhos = []; const v = new Set(); s.traverse(x => { const m = x.material; if (m && m.isMeshPhongMaterial && m.envMap && !v.has(m)) { v.add(m); espelhos.push(m); } }); };
  // níveis
  let nivel = 1, passo = 3, auto = true, escala = 1, soma = 0, nq = 0, ruim = 0, bom = 0, base = 0, base2 = 0, teto = PASSOS.length - 1, subiu = 0, quadro = 0, comTela = false, preparando = false, tempo = 0, fps = 0, fechado = false; const LADO = sol.shadow.camera.right - sol.shadow.camera.left, longe0 = s.fog.far;
  const aplicar = (n, e) => { nivel = n; escala = e; const pr = Math.max(.5, Math.min(dpr, [1, 1.25, 1.5, 2][n]) * e); if (Math.abs(r.getPixelRatio() - pr) > .01) r.setPixelRatio(pr);
    const tam = [1024, 1024, 2048, 4096][n]; if (sol.shadow.mapSize.x !== tam) { sol.shadow.mapSize.set(tam, tam); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } s.fog.far = !n ? Math.min(longe0, 1100) : longe0 >= 2000 ? 2800 : longe0; sol.shadow.normalBias = n > 1 ? .03 : .05;
    const quer = n >= 2 && tela.ok; tela.ao = n === 3; if (quer && !comTela && !preparando) { preparando = true; tela.aquecer(ok => { preparando = false; comTela = ok && nivel >= 2 && !fechado; }); } else if (!quer) { comTela = false; if (tela.rt && !preparando) tela.soltar(); } };
  const escolher = p => { auto = !(G.nivelDe(p) >= 0); teto = soft ? 1 : celular() ? 3 : PASSOS.length - 1; ruim = bom = subiu = soma = nq = 0; if (auto) { let k = null; try { k = JSON.parse(ler('wfm_graf_mundo')); } catch (e) { /* começa do zero */ } passo = soft ? 0 : 3; if (k && k.placa === placa && !soft) { teto = cl(k.teto, 0, teto); passo = cl(k.passo, 0, teto); } aplicar(...PASSOS[passo]); } else aplicar(G.nivelDe(p), 1); };
  const mudou = ev => { if (ev.target && ev.target.matches && ev.target.matches('[data-tq]')) escolher(ev.target.value); }; document.addEventListener('change', mudou);
  // automático: mede 3 s de cada vez. Desce com duas medidas ruins. Para subir faz um teste só: experimenta o degrau de cima e
  // fica com ele se a fluidez quase não mudou; se pesou, volta e guarda, para não tentar de novo neste aparelho
  const memoria = () => gravar('wfm_graf_mundo', JSON.stringify({ placa, passo, teto })), vai = p => { passo = p; aplicar(...PASSOS[p]); };
  const medir = real => { if (!(real > 0) || real > 400 || document.hidden || preparando) return; soma += real; nq++; if (soma < 3000) return; const antes = fps; fps = 1000 * nq / soma; soma = nq = 0; if (!auto || tempo < 6) return;
    if (subiu) { if (++subiu === 2) return; if (subiu === 3) { base2 = fps; return; } const media = (fps + base2) / 2; subiu = 0; if (media < 50 && media < base * .93) { teto = passo - 1; vai(teto); } bom = ruim = 0; return memoria(); }
    if (fps < 26) { bom = 0; if (++ruim >= 2 && passo > 0) { ruim = 0; teto = Math.max(1, passo - 1); vai(passo - 1); memoria(); } } else { ruim = 0; if (fps > (PASSOS[passo + 1] && PASSOS[passo + 1][0] > 1 ? 52 : 42) && passo < teto) { /* só sobe com folga de verdade; para os efeitos da alta, mais ainda */ if (++bom >= 3) { bom = 0; base = (fps + antes) / 2; subiu = 1; vai(passo + 1); } } else bom = 0; } };
  // sombras firmes: o centro do mapa anda de ponto em ponto, então a beirada não treme quando você anda
  const vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3(), off = new T.Vector3(), tmp = new T.Color(), cinza = new T.Color(); r.shadowMap.autoUpdate = false;
  const firmar = () => { const tx = LADO / sol.shadow.mapSize.x; vz.copy(sol.position).sub(sol.target.position).normalize(); vx.set(0, 1, 0).cross(vz).normalize(); vy.copy(vz).cross(vx); const a = sol.target.position.dot(vx), b = sol.target.position.dot(vy); off.copy(vx).multiplyScalar(Math.round(a / tx) * tx - a).addScaledVector(vy, Math.round(b / tx) * tx - b); sol.position.add(off); sol.target.position.add(off); };
  let ult = 0;
  const eu = { get nivel() { return nivel; }, tela, estado: () => ({ nivel: NOMES[nivel], auto, escala, passo, tela: comTela, fps: Math.round(fps), placa }), escolher,
    desenhar(dt, lz, alto) { // no lugar do r.render: as cores e a posição da luz deste quadro já foram definidas pela cidade
      const ag = performance.now(); if (ult && !(WF.Liso && WF.Liso.ocupada(r))) medir(ag - ult); ult = ag; tempo += dt; quadro++; const hora = E.hora, por = lz > 0 && lz < 1 ? 1 - Math.abs(lz - .5) * 2 : 0, ch = Ch.andar(dt, hora, E.seed);
      U.uT.value += dt; U.uDia.value = lz * (1 - .55 * ch); U.uMolha.value = cl(U.uMolha.value + cl(Math.min(1, ch * 1.6) - U.uMolha.value, -dt * .03, dt * .15), 0, 1); U.uFogD.value.set(mix(s.fog.near, 60, ch), mix(s.fog.far, 900, ch));
      if (lz > 0) U.uSol.value.copy(disco.position).sub(cam.position).normalize(); else U.uSol.value.copy(sol.position).sub(sol.target.position).normalize(); disco.visible = false; if (nuvens) nuvens.visible = false;
      const top = ceuMat.uniforms.topo.value, mei = ceuMat.uniforms.meio.value;
      const alt = lz > 0 ? U.uSol.value.y : 0, our = lz > 0 ? Math.max(por, 1 - suave(.06, .5, alt)) : 0; // sol baixo: tudo fica dourado, mesmo antes de começar a escurecer
      U.uOuro.value = our * Math.min(1, lz * 2) * (1 - ch);
      if (our) { mei.lerp(tmp.setRGB(1, .5, .26), our * .5 * Math.min(1, lz * 2)); top.lerp(tmp.setRGB(.24, .26, .5), our * .35 * Math.min(1, lz * 2)); s.fog.color.lerp(tmp.setRGB(.95, .55, .36), our * .45 * Math.min(1, lz * 2)); }
      top.multiplyScalar(mix(.62, 1, lz)); mei.multiplyScalar(mix(.6, 1, lz)); s.fog.color.multiplyScalar(mix(.75, 1, lz));
      // luz: menos claridade espalhada e mais sol, para as formas aparecerem; no fim da tarde o sol fica dourado
      sol.intensity *= mix(1.15, 1.42, lz) * (1 - .72 * ch); hemi.intensity *= mix(.92, .8, lz) * (1 - .18 * ch); hemi.color.lerp(tmp.copy(top), .22 * lz); if (our) { sol.color.lerp(tmp.setRGB(1, .5, .2), our * .62); hemi.color.lerp(tmp.setRGB(1, .8, .72), our * .3); hemi.intensity *= 1 + .22 * our; }
      if (ch) { const m = .25 + .75 * lz; cinza.setRGB(.36 * m, .41 * m, .47 * m); top.lerp(cinza, ch * .8); mei.lerp(tmp.copy(cinza).multiplyScalar(1.35), ch * .8); s.fog.color.lerp(tmp, ch * .8); }
      U.uTopo.value.copy(top); U.uMeio.value.copy(mei); U.uFog.value.copy(s.fog.color); U.uSolCor.value.copy(sol.color).multiplyScalar(lz > 0 ? cl(lz * 2, 0, 1) * (1 - .9 * ch) : .35);
      const u = ceuM.uniforms; u.nCima.value.setRGB(.045, .06, .12).lerp(tmp.setRGB(1.05, 1.06, 1.08), lz).lerp(tmp.setRGB(1.15, .66, .44), our * .75); u.nBaixo.value.setRGB(.02, .028, .06).lerp(tmp.setRGB(.5, .58, .7), lz).lerp(tmp.setRGB(.44, .27, .36), our * .75); if (ch) { u.nCima.value.lerp(tmp.copy(cinza).multiplyScalar(1.3), ch); u.nBaixo.value.lerp(tmp.copy(cinza).multiplyScalar(.75), ch); } u.nuv.value = .75 + .25 * lz; u.halo.value = comTela ? 1 : .4; // no desenho direto o brilho do sol soma mais forte
      r.toneMappingExposure = mix(1.02, .86, lz) + .1 * ch;
      const chove = ch > .01; chuva.visible = chove; if (chove) { const c = chuva.material.uniforms; c.uCam.value.copy(cam.position); c.uQ.value = (U.uT.value * 24) % 7800; c.uOp.value = .16 + .22 * ch; c.uLuz.value = .16 + .84 * lz; chuva.geometry.setDrawRange(0, Math.floor(chuva.userData.n * (nivel ? 1 : .5) * ch) * 2); }
      firmar(); r.shadowMap.needsUpdate = alto > 30 ? quadro % 4 === 0 || quadro < 3 : nivel >= 2 || quadro % (nivel ? 2 : 3) === 0 || quadro < 3;
      if (comTela && tela.ok) { // carros refletindo o céu desta hora
        if (ag - tEsp > 4000) { tEsp = ag; acharEspelhos(); } refletir(hora + ch * 3); r.setRenderTarget(null); const v = espelhos.map(m => [m, m.envMap, m.reflectivity]); for (const m of espelhos) { m.envMap = cubo.texture; m.reflectivity = Math.min(.6, (m.userData.r || .15) * 1.5); }
        tela.forca = mix(1.1, .55, lz) + our * .25; tela.corte = mix(.75, 1.15, lz); tela.vinheta = .13; const ok = tela.desenhar(); for (const [m, e, k] of v) { m.envMap = e; m.reflectivity = k; } if (ok) return; comTela = false; }
      r.render(s, cam);
    },
    fechar() { if (fechado) return; fechado = true; document.removeEventListener('change', mudou); tela.fechar(); chuva.geometry.dispose(); chuva.material.dispose(); for (const x of lixo) x.dispose(); if (U.uRuido.value) { U.uRuido.value.dispose(); U.uRuido.value = null; } Ch.forcado = null; Ch.agora = 0; U.uMolha.value = 0; if (vivoM === eu) vivoM = null; } };
  vivoM = eu; escolher(G.pref()); return eu;
};

// ---------- partida: os mesmos efeitos de tela no estádio ----------
const L3 = WF.Leitor3D && WF.Leitor3D.prototype;
if (L3 && L3.aliviar) {
  const melhorar0 = L3.melhorar, aliviar0 = L3.aliviar, aplicar0 = L3.aplicarQualidade, fechar0 = L3.fechar, aquecer0 = L3.aquecerShaders;
  // no automático, os efeitos só entram se a última partida neste aparelho sobrou em fluidez
  L3.melhorar = function () { melhorar0.call(this); const p = G.pref(); if (this.nivel >= 2 && (p === 'alta' || p === 'ultra' || p === 'auto' && ler('wfm_graf_jogo') === '1')) { const t = this.telaG = new Tela(this.r, this.s, this.cam); t.ao = p === 'ultra'; t.forca = this.noite ? .75 : .4; t.corte = this.noite ? 1.15 : 1.35; t.vinheta = .22; if (!t.ok) this.telaG = null; } };
  L3.aplicarQualidade = function () { aplicar0.call(this); if (G.pref() === 'ultra' && this.nivel === 2 && this.sol.shadow.mapSize.x !== 4096) { this.sol.shadow.mapSize.set(4096, 4096); if (this.sol.shadow.map) { this.sol.shadow.map.dispose(); this.sol.shadow.map = null; } } };
  L3.aquecerShaders = function () { if (!this.telaG) return aquecer0.call(this); try { this.telaG.medir(); this.r.setRenderTarget(this.telaG.rt); aquecer0.call(this); } finally { this.r.setRenderTarget(null); } };
  L3.aliviar = function () { const n = this.nivel, e = this.escala; aliviar0.call(this); if (!this.qAuto) return; if (this.nivel < n || this.escala < e) { this.folga = 0; gravar('wfm_graf_jogo', '0'); if (this.telaG) { this.nivel = n; this.escala = e; if (this.telaSai) return; this.telaSai = true; const sai = () => { this.telaSai = false; if (this.telaG) { this.telaG.fechar(); this.telaG = null; } this.aplicarQualidade(); }; if (WF.Liso) WF.Liso.preparar(this.r, this.s, this.cam, null).then(ok => { if (ok) sai(); else this.telaSai = false; }); else sai(); } return; } // primeiro tira os efeitos; só depois baixa o resto
    if (this.fps !== this.fpsG) { this.fpsG = this.fps; if (!this.telaG && ler('wfm_graf_jogo') === null && this.nivel === 2 && e === 1) { this.folga = this.fps > 57 ? (this.folga || 0) + 1 : 0; if (this.folga >= 20) gravar('wfm_graf_jogo', '1'); } } };
  L3.pintar = function () { if (this.telaG) { if (this.telaG.desenhar()) return; this.telaG = null; } this.r.render(this.s, this.cam); };
  L3.fechar = function () { if (this.telaG) { this.telaG.fechar(); this.telaG = null; } return fechar0.call(this); };
}
})(window);
