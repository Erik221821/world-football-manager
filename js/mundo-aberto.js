/* MUNDO ABERTO: dados e geração da cidade de cada país. Sem tela (a parte 3D fica em mundo-aberto-tela.js).
   A cidade é uma grade de quarteirões com ruas, prédios no estilo do país, praças, um marco da cidade e os lugares do jogador:
   casa, academia, campo de várzea, society dos amigos, ginásio de futsal, CT do clube, concessionária e aeroporto. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, M = WF.Motor;
const N = 7, CELL = 72, RUA = 16, BLK = CELL - RUA, INI = -(N * CELL + RUA) / 2, FIM = -INI; // cidade de -260 a 260 m
const PAISES = {
  br: { nome: 'Brasil', cidade: 'Rio de Janeiro', flag: '🇧🇷', ceu: ['#3f8fe0', '#bfe3ff'], por: ['#ff8a3d', '#ffd29a'], grama: '#5c9e45', areia: '#ecd9a3', mar: '#178fb4', predio: ['#f1ebdd', '#f6c27b', '#8fc5d8', '#f7f7f2', '#eaa6a0', '#a7d7a0', '#fbe18f'], alt: [8, 46], telha: .15, arvore: 'palmeira', marco: 'cristo', praia: 1, morro: 1, carros: ['#e23a2a', '#f2f2f2', '#2a2a2a', '#1f5fbf', '#f2c230', '#9a9a9a'], calcada: 'ondas', montanha: '#3f7a45' },
  ar: { nome: 'Argentina', cidade: 'Buenos Aires', flag: '🇦🇷', ceu: ['#5a9be0', '#d6ecff'], por: ['#ff9d5c', '#ffe0b0'], grama: '#6a9e4c', areia: '#d8c9a0', mar: '#6b8f9e', predio: ['#e8e0d0', '#d9c7a8', '#c7b299', '#f0ece4', '#b8c4cc'], alt: [10, 40], telha: .1, arvore: 'copa', marco: 'obelisco', praia: 0, morro: 0, carros: ['#f2f2f2', '#2a2a2a', '#c7c7c7', '#3a6fb0', '#f2c230'], montanha: '#7d8f6a' },
  en: { nome: 'Inglaterra', cidade: 'Londres', flag: '🏴', ceu: ['#7f9db8', '#d8e1e8'], por: ['#c98a6a', '#e8cfbf'], grama: '#4f8a3e', areia: '#cfc4a8', mar: '#4d6b78', predio: ['#a2533d', '#8c4632', '#d8cbb3', '#b5643f', '#e9e4d8', '#6d6d6d'], alt: [9, 34], telha: .35, arvore: 'copa', marco: 'relogio', praia: 0, morro: 0, carros: ['#c8102e', '#1d2b4f', '#f2f2f2', '#2a2a2a', '#3a6b3a'], montanha: '#5d7d52', nevoa: 1 },
  es: { nome: 'Espanha', cidade: 'Barcelona', flag: '🇪🇸', ceu: ['#3d8de6', '#cfe8ff'], por: ['#ff8f4a', '#ffd8a3'], grama: '#7a9a4a', areia: '#ead7a5', mar: '#1b7fbf', predio: ['#f0d9b5', '#e8c39a', '#f6efe2', '#d9a77a', '#c98f64'], alt: [10, 32], telha: .3, arvore: 'palmeira', marco: 'catedral', praia: 1, morro: 0, carros: ['#f2f2f2', '#c8102e', '#2a2a2a', '#f2c230', '#5a5a5a'], montanha: '#8a8a5a' },
  it: { nome: 'Itália', cidade: 'Roma', flag: '🇮🇹', ceu: ['#4a91de', '#d9ecff'], por: ['#ff8c42', '#ffd9a1'], grama: '#6f9a48', areia: '#e3d1a1', mar: '#2a7fb0', predio: ['#e9b77d', '#d98f5c', '#f1d8a8', '#c9774e', '#f4e7cf', '#b8603d'], alt: [8, 24], telha: .7, arvore: 'pinheiro', marco: 'coliseu', praia: 0, morro: 0, carros: ['#c8102e', '#f2f2f2', '#2a2a2a', '#1f7a3a', '#f2c230'], montanha: '#6f7f4f' },
  de: { nome: 'Alemanha', cidade: 'Berlim', flag: '🇩🇪', ceu: ['#6d9cc9', '#dde9f2'], por: ['#d9885a', '#f0d2b8'], grama: '#4f8a3a', areia: '#d4c6a0', mar: '#4b6e82', predio: ['#e9e4da', '#c9c2b4', '#a7a29a', '#d9cfb8', '#8a8e93'], alt: [12, 38], telha: .45, arvore: 'pinheiro', marco: 'portao', praia: 0, morro: 0, carros: ['#2a2a2a', '#f2f2f2', '#9a9a9a', '#1d3f78', '#c8102e'], montanha: '#4f6f45' },
  fr: { nome: 'França', cidade: 'Paris', flag: '🇫🇷', ceu: ['#5b97d6', '#dbe9f7'], por: ['#ff9a6a', '#ffdcc0'], grama: '#5e9145', areia: '#dccca2', mar: '#3b6f95', predio: ['#ede3cf', '#e3d6bb', '#f3ecdf', '#d8c9a9'], alt: [14, 26], telha: .05, arvore: 'copa', marco: 'torre', praia: 0, morro: 0, carros: ['#f2f2f2', '#1d3f78', '#c8102e', '#2a2a2a', '#9a9a9a'], montanha: '#5f7a55', mansarda: 1 },
  pt: { nome: 'Portugal', cidade: 'Lisboa', flag: '🇵🇹', ceu: ['#3a8ce0', '#d3eaff'], por: ['#ff9248', '#ffd9a6'], grama: '#6c9a46', areia: '#ecdaa8', mar: '#1a86b8', predio: ['#f4efe3', '#f2d27a', '#e8a07a', '#9fc4e0', '#f0b9a6', '#c9e0c0'], alt: [8, 22], telha: .75, arvore: 'palmeira', marco: 'belem', praia: 1, morro: 1, carros: ['#f2f2f2', '#c8102e', '#2a2a2a', '#1f7a3a', '#f2c230'], montanha: '#6a8a50' },
  jp: { nome: 'Japão', cidade: 'Tóquio', flag: '🇯🇵', ceu: ['#5c9fe0', '#e4f1ff'], por: ['#ff8fa0', '#ffd9de'], grama: '#5e9a4a', areia: '#e0d2ae', mar: '#2c7bb0', predio: ['#e9eef2', '#c9d3db', '#f4f4f4', '#a9b6c2', '#ffd1dc'], alt: [12, 70], telha: .1, arvore: 'cerejeira', marco: 'pagode', praia: 1, morro: 0, carros: ['#f2f2f2', '#2a2a2a', '#c8102e', '#9a9a9a', '#f2c230'], montanha: '#5a7a6a', fuji: 1 },
  us: { nome: 'Estados Unidos', cidade: 'Nova York', flag: '🇺🇸', ceu: ['#4a8fe0', '#d9ecff'], por: ['#ff8a50', '#ffd7b0'], grama: '#5a9445', areia: '#e3d3a5', mar: '#2f6f9a', predio: ['#c9b49a', '#9fa9b3', '#7d8a96', '#e0d6c4', '#5f6b78', '#b8c7d4'], alt: [18, 110], telha: 0, arvore: 'copa', marco: 'estatua', praia: 1, morro: 0, carros: ['#f2c230', '#2a2a2a', '#f2f2f2', '#c8102e', '#1d3f78'], montanha: '#5f7f55' },
  mx: { nome: 'México', cidade: 'Cidade do México', flag: '🇲🇽', ceu: ['#3f95e8', '#d9f0ff'], por: ['#ff8340', '#ffd38f'], grama: '#7a9a45', areia: '#e8d29a', mar: '#2a8fb0', predio: ['#f2c94c', '#e46b5c', '#5cb3e4', '#f2f2f2', '#8fd18f', '#e48fd1'], alt: [6, 30], telha: .1, arvore: 'palmeira', marco: 'piramide', praia: 0, morro: 1, carros: ['#f2f2f2', '#2a8f4a', '#c8102e', '#2a2a2a', '#f2c230'], montanha: '#8a7a50' },
  nl: { nome: 'Holanda', cidade: 'Amsterdã', flag: '🇳🇱', ceu: ['#6c9fd0', '#e0ecf6'], por: ['#ff9a5e', '#ffdcc0'], grama: '#4f9a3e', areia: '#d8cba4', mar: '#3c6f8f', predio: ['#7a3b2e', '#a0522d', '#5a3a2a', '#e9e2d4', '#3d4a5a'], alt: [10, 20], telha: .6, arvore: 'copa', marco: 'moinho', praia: 0, morro: 0, carros: ['#f2f2f2', '#ff7f00', '#2a2a2a', '#1d3f78', '#9a9a9a'], montanha: '#4f9a3e', plano: 1, canais: 1 }
};
const DE_PAIS = { Brasil: 'br', Argentina: 'ar', Inglaterra: 'en', Espanha: 'es', Itália: 'it', Alemanha: 'de', França: 'fr', Portugal: 'pt', Japão: 'jp', EUA: 'us', 'Estados Unidos': 'us', México: 'mx', Holanda: 'nl', 'Países Baixos': 'nl' };
const LUGARES = {
  casa: { ico: '🏠', nome: 'Sua casa', txt: 'Descansar, dormir e salvar' },
  academia: { ico: '🏋️', nome: 'Academia', txt: 'Treino de força e fôlego' },
  varzea: { ico: '⚽', nome: 'Campo de várzea', txt: 'Pelada e campeonato do bairro' },
  amigos: { ico: '👥', nome: 'Society dos amigos', txt: 'Racha com os amigos' },
  ginasio: { ico: '🥅', nome: 'Ginásio de futsal', txt: 'Jogos e campeonatos de futsal' },
  ct: { ico: '🏟️', nome: 'CT e estádio', txt: 'Volta para o clube' },
  loja: { ico: '🚗', nome: 'Concessionária', txt: 'Carros e motos' },
  aeroporto: { ico: '✈️', nome: 'Aeroporto', txt: 'Viajar para outro país' },
  praca: { ico: '⛲', nome: 'Praça', txt: 'O marco da cidade' }
};
const VEICULOS = {
  moto: { nome: 'Moto', ico: '🏍️', vmax: 34, acc: 13, giro: 2.3, loja: 'ga_moto' },
  popular: { nome: 'Carro popular', ico: '🚙', vmax: 27, acc: 8.5, giro: 1.6, loja: 'ga_popular' },
  suv: { nome: 'SUV', ico: '🚘', vmax: 30, acc: 8, giro: 1.35, loja: 'ga_suv' },
  esportivo: { nome: 'Esportivo', ico: '🏎️', vmax: 50, acc: 17, giro: 2, loja: 'ga_esportivo' }
};
const rc = i => INI + i * CELL + RUA / 2, bc = j => INI + j * CELL + RUA + BLK / 2; // centro da rua i e do quarteirão j

function gerar(pid, seed) { // cidade do país pid: lista de prédios, árvores, lugares e caminhos; mesma semente, mesma cidade
  const P = PAISES[pid] || PAISES.br, r = M.criarRng(M.hash(seed || 7, pid)), C = { pid, P, N, CELL, RUA, BLK, INI, FIM, predios: [], arvores: [], lugares: [], postes: [], muros: [], quadras: [], casinhas: [] };
  const fixos = { '1,5': 'casa', '3,2': 'academia', '5,5': 'varzea', '1,1': 'amigos', '4,4': 'ginasio', '5,1': 'ct', '2,3': 'loja', '3,3': 'praca' }, ocup = {};
  const troca = [['4,4', '4,2'], ['1,1', '2,1'], ['5,5', '5,4']]; for (const [a, b] of troca) if (r.chance(.5)) { fixos[b] = fixos[a]; delete fixos[a]; }
  for (const k in fixos) { const [i, j] = k.split(',').map(Number), x = bc(i), z = bc(j), tipo = fixos[k]; ocup[k] = tipo; const frente = { x, z: z + BLK / 2 + 3 }; C.lugares.push({ tipo, ...LUGARES[tipo], x, z, bx: frente.x, bz: frente.z, i, j }); C.quadras.push({ tipo, x, z }); }
  C.lugares.push({ tipo: 'aeroporto', ...LUGARES.aeroporto, x: INI - 60, z: 0, bx: INI - 20, bz: 0 });
  const rect = (x, z, w, d, h, cor, extra) => { const b = { x, z, w, d, h, cor, ...extra }; C.predios.push(b); C.muros.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]); return b; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i + ',' + j, x0 = INI + i * CELL + RUA, z0 = INI + j * CELL + RUA, cx = x0 + BLK / 2, cz = z0 + BLK / 2, tipo = ocup[k];
    for (const [px, pz] of [[x0 + 1, z0 + 1], [x0 + BLK - 1, z0 + 1], [x0 + 1, z0 + BLK - 1], [x0 + BLK - 1, z0 + BLK - 1]]) C.postes.push([px, pz]);
    if (tipo) { // construções especiais
      if (tipo === 'casa') { rect(cx - 6, cz - 6, 22, 16, 9, '#f4efe3', { telhado: '#b5523b', tipo: 'casa' }); rect(cx + 14, cz - 8, 10, 12, 5, '#d9d2c4', { tipo: 'garagem' }); for (let a = 0; a < 6; a++) C.arvores.push([x0 + 4 + a * 9, z0 + BLK - 5, 1]); }
      else if (tipo === 'academia') rect(cx, cz - 4, 40, 26, 11, '#2d3440', { placa: 'ACADEMIA', cor2: '#f2c230', vidro: 1, tipo });
      else if (tipo === 'ginasio') rect(cx, cz - 3, 46, 34, 14, '#d9dde3', { placa: 'GINÁSIO DE FUTSAL', cor2: '#1f5fb0', arco: 1, tipo });
      else if (tipo === 'loja') rect(cx, cz - 6, 42, 22, 9, '#e9eef2', { placa: 'CONCESSIONÁRIA', cor2: '#c8102e', vidro: 1, tipo });
      else if (tipo === 'ct') C.estadio = { x: cx, z: cz - 2, r: 24 };
      else if (tipo === 'praca') { C.praca = { x: cx, z: cz }; for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2; C.arvores.push([cx + Math.cos(an) * 20, cz + Math.sin(an) * 20, 1.1]); } }
      else if (tipo === 'varzea') C.campoTerra = { x: cx, z: cz, w: 46, d: 30 };
      else if (tipo === 'amigos') C.society = { x: cx, z: cz, w: 40, d: 26 };
      continue;
    }
    if (r.chance(.13)) { C.quadras.push({ tipo: 'parque', x: cx, z: cz }); for (let a = 0; a < 14; a++) C.arvores.push([x0 + 4 + r.entre(0, BLK - 8), z0 + 4 + r.entre(0, BLK - 8), r.entre(.8, 1.3)]); continue; }
    const centro = 1 - Math.hypot(i - 3, j - 3) / 4.3, alto = P.alt[0] + (P.alt[1] - P.alt[0]) * Math.max(0, centro) * r.entre(.4, 1); // os prédios mais altos ficam no centro
    const lotes = r.chance(.5) ? [[0, 0, 1, 1]] : r.chance(.5) ? [[0, 0, .5, 1], [.5, 0, .5, 1]] : [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
    for (const [a, b, w, d] of lotes) { const W = BLK * w - 6, D = BLK * d - 6, h = Math.max(6, alto * r.entre(.55, 1.1) * (lotes.length > 2 ? .7 : 1)), casa = h < 14 && r.chance(P.telha * 1.5);
      rect(x0 + BLK * a + 3 + W / 2, z0 + BLK * b + 3 + D / 2, W, D, h, r.item(P.predio), { telhado: casa || r.chance(P.telha * .4) ? (pid === 'jp' ? '#3a3f4a' : '#b5523b') : null, mansarda: P.mansarda && h < 30 ? 1 : 0 }); }
    if (r.chance(.5)) C.arvores.push([x0 + 1.5, z0 + BLK / 2, 1]);
  }
  for (let i = 0; i <= N; i++) for (let a = 0; a < 7; a++) C.arvores.push([INI - 40 - r.entre(0, 60), INI + r.entre(0, FIM * 2), r.entre(.9, 1.5)]); // bosque ao lado do aeroporto
  if (P.praia) { C.praia = { x0: FIM + 6, x1: FIM + 70 }; for (let a = 0; a < 24; a++) C.arvores.push([FIM + 10 + r.entre(0, 12), INI + a * (FIM * 2 / 24) + r.entre(-3, 3), 1.2, 'palmeira']); }
  if (P.morro) { C.morro = { x: 120, z: INI - 120, r: 110, h: 70 }; for (let a = 0; a < 150; a++) { const an = r.entre(0, Math.PI * 2), d = Math.sqrt(r()) * 95, x = C.morro.x + Math.cos(an) * d, z = C.morro.z + Math.sin(an) * d; if (z > INI - 28) continue; C.casinhas.push([x, z, alturaMorro(C, x, z), r.item(['#e9a07a', '#f2d27a', '#9fc4e0', '#f4efe3', '#e8b0b0', '#b0d8a0', '#d9c0a0']), r.entre(3, 6)]); } }
  C.marco = P.marco; C.spawn = { x: bc(1) , z: bc(5) + BLK / 2 + 5 };
  C.vagas = [[bc(1) + 18, bc(5) + BLK / 2 + 2, 0], [bc(1) + 26, bc(5) + BLK / 2 + 2, 0], [bc(1) + 34, bc(5) + BLK / 2 + 2, 0], [bc(1) - 18, bc(5) + BLK / 2 + 2, 0]];
  return C;
}
function alturaMorro(C, x, z) { const m = C.morro; if (!m) return 0; const d = Math.hypot(x - m.x, z - m.z) / m.r; return d >= 1 ? 0 : m.h * Math.pow(Math.cos(d * Math.PI / 2), 1.6); }
function bate(C, x, z, raio) { // devolve o empurrão para fora dos prédios, ou null
  if (Math.abs(x) > FIM + 400 || Math.abs(z) > FIM + 400) return { x: -Math.sign(x) * 2, z: -Math.sign(z) * 2 }; let out = null;
  for (const [x0, x1, z0, z1] of C.muros) { if (x < x0 - raio || x > x1 + raio || z < z0 - raio || z > z1 + raio) continue; const dx1 = x - (x0 - raio), dx2 = (x1 + raio) - x, dz1 = z - (z0 - raio), dz2 = (z1 + raio) - z, m = Math.min(dx1, dx2, dz1, dz2);
    out = m === dx1 ? { x: -dx1, z: 0 } : m === dx2 ? { x: dx2, z: 0 } : m === dz1 ? { x: 0, z: -dz1 } : { x: 0, z: dz2 }; return out; }
  if (C.estadio && Math.hypot(x - C.estadio.x, z - C.estadio.z) < C.estadio.r + raio) { const a = Math.atan2(z - C.estadio.z, x - C.estadio.x), d = C.estadio.r + raio - Math.hypot(x - C.estadio.x, z - C.estadio.z); return { x: Math.cos(a) * d, z: Math.sin(a) * d }; }
  return null;
}
function perto(C, x, z, d) { let m = null, md = d || 9; for (const l of C.lugares) { const q = Math.hypot(l.bx - x, l.bz - z); if (q < md) { md = q; m = l; } } return m; }
function hora(t) { const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
function luz(t) { const h = t % 24; return h < 5 || h > 20 ? 0 : h < 7 ? (h - 5) / 2 : h > 18 ? (20 - h) / 2 : 1; } // 0 noite, 1 dia
const CONVITES = [
  { tipo: 'varzea', ico: '⚽', txt: t => `O ${t} te chamou para o Campeonato de Várzea do bairro. Tem troféu e churrasco!` },
  { tipo: 'futsal', ico: '🥅', txt: () => 'Um time de futsal precisa de reforço para o campeonato. Topa jogar no ginásio?' },
  { tipo: 'amigos', ico: '👥', txt: () => 'Racha dos amigos no society hoje. Quem perder paga o açaí!' },
  { tipo: 'academia', ico: '🏋️', txt: () => 'Seu personal: "Treino de perna hoje, sem desculpa!"' },
  { tipo: 'varzea', ico: '🏆', txt: t => `Final de várzea: o ${t} quer você no time. Campo lotado!` }
];
function convite(r, vz) { const c = r.item(CONVITES); return { tipo: c.tipo, ico: c.ico, txt: c.txt(r.item(vz)[0]), id: Math.floor(r() * 1e9) }; }
WF.MundoAberto = Object.assign(WF.MundoAberto || {}, { PAISES, DE_PAIS, LUGARES, VEICULOS, gerar, bate, perto, hora, luz, alturaMorro, convite, rc, bc, N, CELL, RUA, BLK, INI, FIM });
})(typeof window !== 'undefined' ? window : globalThis);
