/* AUTOESCOLA (sem tela, roda no node): carteira de motorista por categoria, aulas, placas desenhadas, banco de perguntas, faltas da prova prática
   e os percursos (rua, baliza e pista de moto). O desenho e os painéis ficam em js/mundo-autoescola.js.
   E.cnh continua sendo só o número de pontos (0 a 20, a polícia usa); todo o resto mora em E.carteira:
   { cats: { A: dia }, val, prov (dia em que deixa de ser provisória), susp, prazo (hora do relógio da cidade, só para saves antigos), mat, vista, mod, teo, prat, rep, deve } */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, M = WF.Motor, MA = () => WF.MundoAberto, KMH = 3.6 / 1.34, hyp = Math.hypot, giro = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const NOME = 'Autoescola Pé na Tábua', PROV = 50, VALE = 500, LIM_PROV = 10, LIM_PTS = 20, PRAZO = 72, LIMITE = 60; // dias do jogo, pontos, horas de prazo do save antigo e km/h nas aulas

// ---------- categorias ----------
const CATS = {
  A: { ico: '🏍️', nome: 'Motos', txt: 'Moto, scooter e triciclo', k: .006, teo: 'g', aulas: ['pista'], exame: ['pista'], tipo: 'moto' },
  B: { ico: '🚗', nome: 'Carros', txt: 'Carro, SUV e picape', k: .008, teo: 'g', aulas: ['rua', 'baliza'], exame: ['baliza', 'rua'], tipo: 'escola' },
  D: { ico: '🚌', nome: 'Ônibus e caminhão', txt: 'Precisa ter a categoria B', k: .012, teo: 'D', aulas: ['rua'], exame: ['rua'], tipo: 'onibus', pede: 'B' },
  N: { ico: '🚤', nome: 'Arrais (barco)', txt: 'Lancha, barco e moto aquática', k: .01, teo: 'N', sim: 1 },
  V: { ico: '✈️', nome: 'Brevê (voo)', txt: 'Avião pequeno e helicóptero', k: .04, teo: 'V', sim: 1 }
};
const SEM = /^(bici|bike|patinete|skate|cavalo|carrinho)/, AGUA = /^(barco|lancha|jet|moto_?aqua|iate|veleiro|bote)/, AR = /^(heli|aviao|avião|jatinho|planador|ultraleve|paramotor|balao)/, GRANDE = /^(onibus|ônibus|caminh|carreta|micro|lixeiro|bombeiro|betoneira|trator|guincho)/;
function catDe(v) { // a categoria que o veículo pede ('' = não precisa). O veículo pode trazer a sua em v.cat
  if (!v) return ''; if (v.cat !== undefined && (v.cat === '' || CATS[v.cat])) return v.cat; const t = String(v.tipo || ''); if (v.bici || SEM.test(t)) return ''; if (v.barco || AGUA.test(t)) return 'N'; if (v.voa || AR.test(t)) return 'V'; if (v.onibus || v.caminhao || GRANDE.test(t)) return 'D'; return v.moto ? 'A' : 'B';
}
const num = (v, p) => typeof v === 'number' && isFinite(v) ? v : p, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const dia = (E, C) => Math.floor((E.hora || 0) / 24) + (C ? num(C.temporada, 0) * PROV + num(C.data, 0) : 0); // na carreira, a temporada também faz o tempo passar
/* velho = save de antes da autoescola, de quem já dirigia: a carteira venceu há pouco e ainda vale por 3 dias do jogo */
function padrao(E, C) {
  const novo = !E.carteira || typeof E.carteira !== 'object', c = E.carteira = obj(E.carteira), loja = C && C.eu && C.eu.loja || {}, veic = MA() ? Object.values(MA().VEICULOS).some(v => v.loja && loja[v.loja]) : false;
  for (const k of ['cats', 'mat', 'teo', 'prat', 'rep']) c[k] = obj(c[k]); for (const k of ['val', 'prov', 'susp', 'prazo', 'vista', 'mod', 'deve']) c[k] = num(c[k], 0); E.cnh = num(E.cnh, 0);
  if (novo && (E.boasVindas || veic || C && (E.garagem || []).length)) { c.prazo = (E.hora || 0) + PRAZO; c.antiga = 1; } return c;
}
const cobre = (c, cat) => !cat || !!c.cats[cat] || cat === 'B' && !!c.cats.D, habil = c => Object.keys(c.cats).length > 0, limite = (E, d) => d < E.carteira.prov ? LIM_PROV : LIM_PTS;
function pode(E, v, d) { // { ok, motivo, cat, prazo }
  const c = E.carteira, cat = catDe(v); if (!cat || v.escola) return { ok: true, cat, motivo: '' }; const agua = cat === 'N' || cat === 'V';
  if (c.susp && !agua) return { ok: false, cat, susp: 1, motivo: 'Sua carteira está suspensa por excesso de pontos. Faça a reciclagem na autoescola.' };
  if (cobre(c, cat)) return !agua && d > c.val ? { ok: false, cat, venc: 1, motivo: 'Sua carteira venceu. Renove na autoescola: é só o exame de vista.' } : { ok: true, cat, motivo: '' };
  if (c.prazo > (E.hora || 0)) return { ok: true, cat, prazo: Math.ceil(c.prazo - (E.hora || 0)), motivo: '' };
  return { ok: false, cat, motivo: agua ? `Falta o curso de ${CATS[cat].nome}. Ele é dado na autoescola.` : `Falta a categoria ${cat} (${CATS[cat].nome.toLowerCase()}) na sua carteira.` };
}
function pontos(E, n, d) { // soma pontos; quem passa do limite fica suspenso. Devolve { total, limite, susp }
  const c = E.carteira, L = limite(E, d); E.cnh = Math.max(0, num(E.cnh, 0) + (n || 0)); let caiu = false; if (habil(c) && !c.susp && E.cnh >= L) { c.susp = 1; c.ptsSusp = E.cnh; E.cnh = 0; caiu = true; } return { total: E.cnh, limite: L, susp: !!c.susp, caiu };
}
function conceder(E, cat, d) { const c = E.carteira; if (cat !== 'N' && cat !== 'V') { if (!['A', 'B', 'D'].some(k => c.cats[k])) { c.prov = d + PROV; c.val = d + VALE; E.cnh = 0; } c.prazo = 0; } c.cats[cat] = d + 1; c.num = c.num || String(10000000000 + M.hash(E.seed || 7, 'cnh') % 89999999999); return c; }
const reciclar = E => { const c = E.carteira; c.susp = 0; c.ptsSusp = 0; E.cnh = 0; }, renovar = (E, d) => { E.carteira.val = d + VALE; };
const preco = (oque, base, c) => { const k = CATS[oque] ? CATS[oque].k * (c && c.antiga ? .5 : 1) : { remarca: .0006, recicla: .003, renova: .001 }[oque] || 0; return Math.max(.001, Math.round(k * base * 1000) / 1000); };
function etapas(c, cat) { // o caminho da categoria, na ordem; a primeira que não está feita é a próxima
  const D = CATS[cat], l = []; if (!D.sim) l.push({ id: 'vista', ico: '👁️', nome: 'Exame de vista e reflexo', ok: !!c.vista }); const mods = MODULOS[D.teo].length, feitos = num(D.teo === 'g' ? c.mod : c['mod' + D.teo], 0);
  l.push({ id: 'aulas', ico: '📚', nome: `Aulas teóricas (${Math.min(feitos, mods)} de ${mods})`, ok: feitos >= mods || !!c.teo[D.teo], pula: D.teo === 'g' && !!c.antiga }, { id: 'prova', ico: '📝', nome: 'Prova teórica', ok: !!c.teo[D.teo] });
  if (D.sim) l.push({ id: 'sim', ico: D.ico, nome: 'Prova no simulador', ok: !!c.cats[cat] }); else { const n = num(c.prat[cat], 0); D.aulas.forEach((a, i) => l.push({ id: 'aula' + i, aula: a, ico: a === 'baliza' ? '🅿️' : a === 'pista' ? '🚧' : '🛣️', nome: { rua: 'Aula prática na rua', baliza: 'Aula de baliza', pista: 'Aula na pista: slalom, prancha e oito' }[a], ok: n > i })); l.push({ id: 'exame', ico: '🏁', nome: 'Prova prática', ok: !!c.cats[cat] }); }
  return l;
}
const proxima = (c, cat) => { const l = etapas(c, cat), i = l.findIndex(e => !e.ok); return i < 0 ? null : l[i].pula ? { ...l[i], tambem: l[i + 1] } : l[i]; };

// ---------- placas de verdade, em desenho ----------
const AMA = '#f7c325', VM = '#c8161d', PT = '#17181b', AZ = '#14509a';
const seta = (d, w) => `<path d="${d}" fill="none" stroke="${PT}" stroke-width="${w || 9}" stroke-linejoin="round"/>`, ponta = (x, y, a, s) => `<path d="M-${s || 13} 4L0-${(s || 13) + 3}L${s || 13} 4z" transform="translate(${x} ${y})rotate(${a})" fill="${PT}"/>`;
const reg = (m, corta) => `<circle cx="60" cy="60" r="56" fill="${VM}"/><circle cx="60" cy="60" r="45" fill="#fff"/>${m}${corta ? `<path d="M29 29L91 91" stroke="${VM}" stroke-width="10"/>` : ''}`, adv = m => `<rect x="20" y="20" width="80" height="80" rx="7" transform="rotate(45 60 60)" fill="${PT}"/><rect x="23" y="23" width="74" height="74" rx="5" transform="rotate(45 60 60)" fill="${AMA}"/>${m}`, letra = (t, s, y, c) => `<text x="60" y="${y || 78}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${s || 50}" fill="${c || PT}">${t}</text>`;
const gente = (x, y, s) => `<g transform="translate(${x} ${y})scale(${s || 1})" stroke="${PT}" stroke-width="6" stroke-linecap="round" fill="none"><circle cx="0" cy="-22" r="5" fill="${PT}" stroke="none"/><path d="M0-12L-2 4L-11 20M-2 4L9 19M-12-2L0-11L11-3"/></g>`;
const PLACAS = {
  pare: ['Parada obrigatória', 'Pare o veículo por completo antes da faixa, olhe e só então siga.', `<path d="M38 4h44l34 34v44l-34 34H38L4 82V38z" fill="${VM}"/><path d="M40 9h40l31 31v40l-31 31H40L9 80V40z" fill="none" stroke="#fff" stroke-width="3"/>${letra('PARE', 33, 72, '#fff')}`],
  prefere: ['Dê a preferência', 'Diminua e deixe passar quem está na outra via.', `<path d="M4 12h112L60 112z" fill="${VM}"/><path d="M25 24h70L60 88z" fill="#fff"/>`],
  proibido: ['Sentido proibido', 'Ninguém entra por aqui: é a contramão.', `<circle cx="60" cy="60" r="56" fill="${VM}"/><rect x="22" y="49" width="76" height="22" rx="3" fill="#fff"/>`],
  v60: ['Velocidade máxima permitida', 'O número é o limite em km/h, não uma sugestão.', reg(letra('60', 48, 77))],
  esquerda: ['Proibido virar à esquerda', 'Siga em frente e procure outro caminho.', reg(seta('M74 90V58Q74 46 62 46H50') + ponta(43, 46, -90), 1)],
  retorno: ['Proibido retornar', 'Aqui não pode fazer a volta em U.', reg(seta('M78 90V52Q78 34 60 34T42 52V68') + ponta(42, 72, 180), 1)],
  ultrapassar: ['Proibido ultrapassar', 'Fique atrás do veículo da frente.', reg(`<g fill="${PT}"><path d="M66 82V50l5-10h10l5 10v32z"/><path d="M34 82V50l5-10h10l5 10v32z" fill="${VM}"/></g>`, 1)],
  estacionar: ['Proibido estacionar', 'Parar para alguém descer pode; largar o carro, não.', reg(letra('E', 58, 81), 1)],
  parar: ['Proibido parar e estacionar', 'Nem por um minutinho com o pisca ligado.', reg(letra('E', 58, 81) + `<path d="M91 29L29 91" stroke="${VM}" stroke-width="10"/>`, 1)],
  frente: ['Siga em frente', 'Só é permitido seguir reto.', reg(seta('M60 92V44') + ponta(60, 40, 0))],
  duas: ['Mão dupla', 'Há veículos vindo no sentido contrário.', reg(seta('M46 88V46') + ponta(46, 44, 0, 11) + seta('M74 32V74') + ponta(74, 76, 180, 11))],
  curva: ['Curva acentuada à direita', 'Reduza antes da curva, não no meio dela.', adv(seta('M50 88V62Q50 50 62 50H72') + ponta(74, 50, 90))],
  sinuosa: ['Pista sinuosa à esquerda', 'Várias curvas seguidas pela frente.', adv(seta('M66 92Q74 80 60 70T58 50Q66 42 56 34', 8) + ponta(54, 32, -25, 10))],
  cruzamento: ['Cruzamento de vias', 'Atenção a quem vem pelos lados.', adv(`<path d="M60 30V90M30 60H90" stroke="${PT}" stroke-width="12"/>`)],
  semaforo: ['Semáforo à frente', 'Prepare-se: pode ter que parar.', adv(`<rect x="47" y="30" width="26" height="60" rx="5" fill="${PT}"/><circle cx="60" cy="42" r="7" fill="#ff3b30"/><circle cx="60" cy="60" r="7" fill="#ffc21f"/><circle cx="60" cy="78" r="7" fill="#2cd36a"/>`)],
  lombada: ['Saliência ou lombada', 'Diminua, ou a suspensão reclama.', adv(`<path d="M30 74Q60 34 90 74z" fill="${PT}"/>`)],
  pedestre: ['Passagem sinalizada de pedestres', 'Tem faixa logo à frente: a vez é de quem está a pé.', adv(gente(60, 62, 1.15) + `<path d="M40 92h8M56 92h8M72 92h8" stroke="${PT}" stroke-width="5"/>`)],
  escola: ['Área escolar', 'Crianças por perto: bem devagar.', adv(gente(48, 64, .95) + gente(73, 68, .78))],
  escorrega: ['Pista escorregadia', 'Freie com suavidade e aumente a distância.', adv(`<path d="M46 56V44l5-9h18l5 9v12z" fill="${PT}"/><path d="M50 62q-10 8 0 15t-2 14M70 62q10 8 0 15t2 14" fill="none" stroke="${PT}" stroke-width="5"/>`)],
  estreita: ['Estreitamento de pista ao centro', 'A pista vai ficar mais apertada dos dois lados.', adv(`<path d="M42 90V70L52 54V32M78 90V70L68 54V32" fill="none" stroke="${PT}" stroke-width="8"/>`)],
  obras: ['Obras na pista', 'Placa laranja é temporária: homens trabalhando.', `<g>${adv(gente(56, 58, 1) + `<path d="M68 82q10-16 22 0z" fill="${PT}"/><path d="M62 54L78 78" stroke="${PT}" stroke-width="4"/>`).replace(AMA, '#ff8a1f')}</g>`],
  hospital: ['Hospital', 'Placa azul indica um serviço. Aqui, nada de buzina.', `<rect x="14" y="6" width="92" height="108" rx="8" fill="${AZ}"/><rect x="26" y="20" width="68" height="68" fill="#fff"/><path d="M52 28h16v18h18v16H68v18H52V62H34V46h18z" fill="${VM}"/>`],
  cinto: ['Use o cinto de segurança', 'Vale para todos os bancos, inclusive o de trás.', `<rect x="10" y="10" width="100" height="100" rx="12" fill="${AZ}"/><g stroke="#fff" fill="none" stroke-width="8" stroke-linecap="round"><circle cx="58" cy="34" r="9" fill="#fff" stroke="none"/><path d="M40 96V62q0-10 18-10t18 10v34"/><path d="M42 58L76 90" stroke="${AMA}" stroke-width="7"/></g>`]
};
const placa = (id, tam) => PLACAS[id] ? `<svg viewBox="0 0 120 120" width="${tam || 96}" height="${tam || 96}" role="img" aria-label="${PLACAS[id][0]}">${PLACAS[id][2]}</svg>` : '';

// ---------- aulas teóricas: módulos com cartões { t: título, x: texto, p: placa, i: ícone } ----------
const MODULOS = {
  g: [
    ['Placas que mandam', [{ p: 'pare', t: 'Vermelho e branco é ordem', x: 'São as placas de regulamentação. Desobedecer dá multa. A do PARE pede roda parada de verdade, não uma passadinha lenta.' }, { p: 'prefere', t: 'Dê a preferência', x: 'O triângulo de ponta para baixo diz: a outra via passa primeiro. Se ninguém vem, você pode seguir.' }, { p: 'v60', t: 'Velocidade máxima', x: 'Sem placa na cidade, vale: 30 km/h na via local, 40 na coletora, 60 na arterial e 80 na de trânsito rápido.' }, { p: 'estacionar', t: 'Um risco ou dois?', x: 'E com um risco: não pode estacionar, mas pode parar para alguém descer. Com dois riscos, não pode nem parar.' }]],
    ['Placas que avisam', [{ p: 'curva', t: 'Amarelo é atenção', x: 'As placas de advertência avisam o que vem pela frente. Diminua antes, e não em cima do problema.' }, { p: 'pedestre', t: 'Olha a faixa', x: 'Pedestre na faixa passa primeiro. Se o sinal abriu e alguém ainda atravessa, espere terminar.' }, { p: 'obras', t: 'Laranja é passageiro', x: 'Placa laranja é de obra. O caminho muda, a pista aperta e a paciência trabalha.' }, { p: 'hospital', t: 'Azul ajuda', x: 'Placas azuis, verdes e marrons indicam serviços, destinos e pontos turísticos.' }]],
    ['Quem passa primeiro?', [{ i: '🚦', t: 'As cores do semáforo', x: 'Verde: siga com atenção. Amarelo: pare, se der para parar com segurança. Vermelho: pare antes da faixa de retenção.' }, { i: '👉', t: 'Cruzamento sem placa', x: 'Passa primeiro quem vem pela sua direita. Na rotatória, passa quem já está girando nela.' }, { i: '👮', t: 'O agente manda mais', x: 'A ordem do agente vale mais que o semáforo; o semáforo vale mais que a placa; a placa vale mais que a regra geral.' }, { i: '🚑', t: 'Sirene ligada', x: 'Ambulância, bombeiro e polícia com sirene e luz: vá para a direita, deixe a esquerda livre e pare se precisar.' }]],
    ['Direção defensiva', [{ i: '↔️', t: 'Regra dos dois segundos', x: 'Veja o carro da frente passar por um poste e conte: cinquenta e um, cinquenta e dois. Passou antes? Está colado demais. Na chuva, dobre.' }, { i: '🌧️', t: 'Quando o carro boia', x: 'Na aquaplanagem, o pneu perde o chão. Tire o pé do acelerador, segure firme o volante e não pise forte no freio.' }, { i: '🚲', t: 'Um metro e meio', x: 'É a distância lateral para passar por um ciclista. E devagar.' }, { i: '📵', t: 'Celular e bebida', x: 'Celular na mão é infração gravíssima. Bebeu? Não dirige: a tolerância é zero. Chame um amigo ou vá de táxi.' }]],
    ['Acidente e cidadania', [{ i: '⚠️', t: 'Primeiro, sinalize', x: 'Pisca-alerta ligado e triângulo a pelo menos 30 metros. Em rodovia, mais longe ainda. Um acidente não pode virar dois.' }, { i: '📞', t: 'Chame ajuda', x: 'SAMU 192, Bombeiros 193, Polícia Militar 190 e Polícia Rodoviária Federal 191. Diga o lugar, quantas pessoas e como estão.' }, { i: '🪖', t: 'O que não fazer', x: 'Não mova quem está ferido, não tire o capacete do motociclista e não dê água nem remédio. Converse, acalme e espere o socorro.' }, { i: '🪪', t: 'Pontos na carteira', x: 'Leve vale 3, média 4, grave 5 e gravíssima 7. Aqui na cidade, 20 pontos suspendem a carteira. Na provisória, bastam 10.' }]]
  ],
  D: [['Gente a bordo', [{ i: '🚌', t: 'Você leva vidas', x: 'Só saia com as portas fechadas e os passageiros acomodados. Freada brusca derruba gente e sacola de feira.' }, { i: '↩️', t: 'Curva de gigante', x: 'A traseira corta caminho. Abra mais a curva e cuide do ciclista que some no ponto cego.' }, { i: '⛰️', t: 'Descida é no motor', x: 'Desça engrenado, usando o freio-motor. Freio usado sem parar esquenta e perde força.' }, { i: '🚏', t: 'No ponto', x: 'Seta, encoste, pare junto ao meio-fio e só então abra as portas.' }]]],
  N: [['Na água', [{ i: '🟢', t: 'Direita é boreste', x: 'Olhando para a proa, a direita é boreste, de luz verde. A esquerda é bombordo, de luz vermelha.' }, { i: '🚤', t: 'Proa com proa', x: 'Dois barcos de frente: cada um guina para boreste, a direita, e passa tranquilo.' }, { i: '🦺', t: 'Colete para todos', x: 'Um colete por pessoa, no tamanho certo. Perto de banhista não se navega: motor longe da praia.' }, { i: '⛈️', t: 'Olhe o céu', x: 'Veja a previsão, avise em terra para onde vai e volte se o tempo fechar.' }]]],
  V: [['No ar', [{ i: '✅', t: 'Lista na mão', x: 'Piloto bom não confia na memória: confere combustível, comandos e documentos na lista, item por item.' }, { i: '🌬️', t: 'De cara para o vento', x: 'Pousar e decolar contra o vento usa menos pista.' }, { i: '📐', t: 'O estol', x: 'Nariz alto demais e pouca velocidade: a asa perde sustentação. Baixe o nariz e ganhe velocidade.' }, { i: '🗼', t: 'Fale com a torre', x: 'Ninguém entra na pista sem autorização. Repita o que ouviu, para confirmar.' }]]]
};

// ---------- banco de perguntas: [tema, pergunta, certa, errada, errada, errada, placa] (as respostas são embaralhadas na hora) ----------
const PERG = {
  g: [
    ['Placas', 'O que esta placa manda fazer?', 'Parar por completo antes de seguir', 'Diminuir e passar devagar', 'Parar só se vier outro veículo', 'Buzinar e seguir', 'pare'],
    ['Placas', 'Você encontra esta placa. O que faz?', 'Deixa passar quem está na outra via', 'Segue, porque a preferência é sua', 'Para sempre, mesmo sem ninguém', 'Faz o retorno', 'prefere'],
    ['Placas', 'O que significa esta placa?', 'Sentido proibido', 'Rua sem saída', 'Parada de ônibus', 'Pista interditada para obras', 'proibido'],
    ['Placas', 'O número desta placa indica:', 'A velocidade máxima permitida', 'A velocidade mínima', 'A distância até a próxima cidade', 'O número da rodovia', 'v60'],
    ['Placas', 'Diante desta placa, você:', 'Não pode virar à esquerda', 'Deve virar à esquerda', 'Só pode virar à esquerda com o sinal aberto', 'Pode virar se der seta', 'esquerda'],
    ['Placas', 'O que é proibido aqui?', 'Fazer o retorno', 'Virar à direita', 'Estacionar', 'Ultrapassar', 'retorno'],
    ['Placas', 'Esta placa proíbe:', 'Ultrapassar', 'Andar lado a lado com motos', 'Carros vermelhos', 'Estacionar em fila dupla', 'ultrapassar'],
    ['Placas', 'Com esta placa, na calçada, você pode:', 'Parar rápido para alguém descer', 'Estacionar por até uma hora', 'Estacionar com o pisca-alerta ligado', 'Estacionar só à noite', 'estacionar'],
    ['Placas', 'E com esta, o que é permitido junto ao meio-fio?', 'Nem parar, nem estacionar', 'Parar por cinco minutos', 'Estacionar com o motorista dentro', 'Parar com o pisca-alerta', 'parar'],
    ['Placas', 'Esta placa avisa que a via tem:', 'Mão dupla de circulação', 'Duas faixas no mesmo sentido', 'Retorno permitido', 'Ultrapassagem livre', 'duas'],
    ['Placas', 'Esta placa obriga você a:', 'Seguir em frente', 'Acelerar', 'Dar a preferência', 'Procurar a rodovia', 'frente'],
    ['Placas', 'O que vem pela frente?', 'Uma curva acentuada à direita', 'Uma rua obrigatória à direita', 'Um retorno à direita', 'Um estacionamento', 'curva'],
    ['Placas', 'Esta placa avisa sobre:', 'Várias curvas seguidas', 'Pista molhada', 'Cobras na pista', 'Rio próximo', 'sinuosa'],
    ['Placas', 'Ao ver esta placa, o certo é:', 'Reduzir e olhar os dois lados', 'Acelerar para passar logo', 'Parar no meio e esperar', 'Desligar o farol', 'cruzamento'],
    ['Placas', 'Esta placa quer dizer:', 'Há um semáforo à frente', 'O semáforo está quebrado', 'Luzes de Natal na via', 'Proibido parar', 'semaforo'],
    ['Placas', 'O que esta placa indica?', 'Lombada à frente', 'Túnel à frente', 'Morro com vista bonita', 'Ponte estreita', 'lombada'],
    ['Placas', 'Diante desta placa, o motorista deve:', 'Reduzir e dar a vez a quem atravessa', 'Buzinar para afastar as pessoas', 'Seguir na mesma velocidade', 'Mudar para a contramão', 'pedestre'],
    ['Placas', 'Esta placa aparece perto de:', 'Escolas', 'Estádios', 'Aeroportos', 'Postos de combustível', 'escola'],
    ['Placas', 'Qual é o cuidado certo com esta placa?', 'Reduzir sem freadas bruscas', 'Frear com toda a força', 'Acelerar para não derrapar', 'Puxar o freio de mão', 'escorrega'],
    ['Placas', 'O que vai acontecer com a pista?', 'Vai ficar mais estreita dos dois lados', 'Vai ganhar mais uma faixa', 'Vai terminar', 'Vai virar mão única', 'estreita'],
    ['Placas', 'A cor laranja desta placa indica:', 'Uma situação temporária, de obra', 'Uma proibição para sempre', 'Um ponto turístico', 'Uma via exclusiva de ônibus', 'obras'],
    ['Placas', 'Esta placa azul indica:', 'Um serviço: hospital por perto', 'Uma proibição', 'Um perigo na pista', 'O limite de velocidade', 'hospital'],
    ['Placas', 'Placas vermelhas e brancas, como a do PARE, são de:', 'Regulamentação', 'Advertência', 'Indicação', 'Propaganda'],
    ['Placas', 'Placas amarelas em forma de losango são de:', 'Advertência', 'Regulamentação', 'Turismo', 'Serviços auxiliares'],
    ['Pista', 'A linha amarela contínua no meio da rua quer dizer:', 'Proibido ultrapassar', 'Ultrapassagem liberada', 'Faixa só de ônibus', 'Estacionamento permitido'],
    ['Pista', 'As linhas brancas entre as faixas separam:', 'Faixas do mesmo sentido', 'Sentidos opostos', 'A rua da calçada', 'Carros de motos'],
    ['Pista', 'A linha amarela no centro separa:', 'Sentidos opostos de circulação', 'Faixas do mesmo sentido', 'A ciclovia', 'A área de carga'],
    ['Pista', 'Com o sinal fechado, o carro deve parar:', 'Antes da faixa de retenção', 'Em cima da faixa de pedestres', 'Depois da faixa de pedestres', 'No meio do cruzamento'],
    ['Semáforo', 'O sinal ficou amarelo e dá para parar com segurança. Você:', 'Para', 'Acelera', 'Buzina e passa', 'Dá ré'],
    ['Semáforo', 'O sinal abriu, mas um pedestre ainda atravessa. Você:', 'Espera ele terminar', 'Avança devagar para apressar', 'Buzina e segue', 'Desvia pela calçada'],
    ['Semáforo', 'Avançar o sinal vermelho é infração:', 'Gravíssima', 'Leve', 'Média', 'Não é infração de madrugada'],
    ['Preferência', 'Em um cruzamento sem nenhuma sinalização, passa primeiro:', 'Quem vem pela direita', 'Quem vem pela esquerda', 'O carro maior', 'Quem buzinar antes'],
    ['Preferência', 'Na rotatória sem placas, a preferência é de quem:', 'Já está circulando nela', 'Quer entrar nela', 'Está mais rápido', 'Vem da rua mais larga'],
    ['Preferência', 'O semáforo está verde, mas o agente manda parar. Você:', 'Para: o agente manda mais', 'Segue: o sinal está verde', 'Segue devagar', 'Pergunta ao passageiro'],
    ['Preferência', 'Uma ambulância com sirene e luzes vem atrás. O certo é:', 'Ir para a direita e deixar a esquerda livre', 'Acelerar na frente dela', 'Parar onde estiver, no meio da via', 'Seguir atrás dela para ganhar tempo'],
    ['Preferência', 'Pedestre na faixa sem semáforo. Quem passa primeiro?', 'O pedestre', 'O carro', 'Quem chegou antes', 'A moto'],
    ['Preferência', 'Ao sair da garagem para a rua, a preferência é:', 'De pedestres e de quem já está na via', 'Sua, porque a garagem é sua', 'De quem der seta', 'Do carro mais novo'],
    ['Normas', 'Sem placa, a velocidade máxima em via arterial na cidade é:', '60 km/h', '80 km/h', '40 km/h', '100 km/h'],
    ['Normas', 'Sem placa, a velocidade máxima em via local é:', '30 km/h', '50 km/h', '60 km/h', '20 km/h'],
    ['Normas', 'Sem placa, a velocidade máxima em via coletora é:', '40 km/h', '70 km/h', '20 km/h', '80 km/h'],
    ['Normas', 'Sem placa, a velocidade máxima em via urbana de trânsito rápido é:', '80 km/h', '60 km/h', '110 km/h', '120 km/h'],
    ['Normas', 'A ultrapassagem deve ser feita, em regra:', 'Pela esquerda', 'Pela direita', 'Pelo acostamento', 'Por onde couber'],
    ['Normas', 'Quando a seta deve ser ligada?', 'Antes da manobra, com antecedência', 'Durante a manobra', 'Depois da manobra', 'Só quando há polícia'],
    ['Normas', 'Estacionar perto da esquina só é permitido a partir de:', '5 metros', '1 metro', '2 metros', '3 metros'],
    ['Normas', 'O cinto de segurança é obrigatório para:', 'Todos os ocupantes', 'Só quem dirige', 'Só os bancos da frente', 'Só em rodovia', 'cinto'],
    ['Normas', 'Criança que ainda não fez 10 anos e tem menos de 1,45 m deve viajar:', 'No banco de trás, com o equipamento próprio para o seu tamanho', 'No banco da frente, com cinto', 'No colo de um adulto', 'Em qualquer banco, sem equipamento'],
    ['Normas', 'A buzina deve ser usada:', 'Com um toque breve, para evitar acidente', 'Para apressar o carro da frente', 'Para cumprimentar os amigos', 'Quando o sinal abre'],
    ['Normas', 'Segurar o celular enquanto dirige é infração:', 'Gravíssima', 'Leve', 'Permitida em baixa velocidade', 'Média'],
    ['Normas', 'Dirigir depois de beber:', 'É proibido em qualquer quantidade', 'Pode, se for só um copo', 'Pode, se o caminho for curto', 'Pode, depois de um café'],
    ['Normas', 'Estacionar em vaga de idoso ou de pessoa com deficiência, sem credencial, é infração:', 'Gravíssima', 'Leve', 'Média', 'Não é infração se for rápido'],
    ['Normas', 'O pisca-alerta serve para:', 'Imobilização e situações de emergência', 'Estacionar em local proibido', 'Andar na chuva normalmente', 'Agradecer no trânsito'],
    ['Normas', 'Jogar lixo pela janela do carro:', 'É infração de trânsito', 'É permitido em rodovia', 'Pode, se for papel', 'Só é feio'],
    ['Carteira', 'A infração gravíssima soma quantos pontos na carteira?', '7', '3', '5', '10'],
    ['Carteira', 'A infração leve soma quantos pontos?', '3', '1', '4', '7'],
    ['Carteira', 'A primeira habilitação, a permissão para dirigir, vale por:', '1 ano', '6 meses', '5 anos', '10 anos'],
    ['Carteira', 'Quem tem só a categoria B pode dirigir:', 'Carro de passeio', 'Moto', 'Ônibus', 'Carreta'],
    ['Carteira', 'Para pilotar moto, é preciso ter a categoria:', 'A', 'B', 'C', 'E'],
    ['Defensiva', 'Direção defensiva é:', 'Dirigir prevendo o erro dos outros', 'Dirigir sempre bem devagar', 'Não deixar ninguém ultrapassar', 'Dirigir perto do carro da frente'],
    ['Defensiva', 'Em pista seca, a distância para o carro da frente deve ser de pelo menos:', '2 segundos', 'Meio segundo', '1 metro', 'A largura de um carro'],
    ['Defensiva', 'Com chuva, a distância do carro da frente deve:', 'Aumentar', 'Diminuir', 'Ficar igual', 'Ser de um metro'],
    ['Defensiva', 'O carro aquaplanou. O que fazer?', 'Tirar o pé do acelerador e segurar firme o volante', 'Pisar fundo no freio', 'Virar o volante de um lado para o outro', 'Acelerar'],
    ['Defensiva', 'Ao passar por um ciclista, a distância lateral mínima é de:', '1,5 metro', '50 centímetros', '80 centímetros', '20 centímetros'],
    ['Defensiva', 'Com neblina, o farol certo é o:', 'Baixo', 'Alto', 'Nenhum', 'Só o pisca-alerta em movimento'],
    ['Defensiva', 'Bateu o sono na estrada. O certo é:', 'Parar em local seguro e descansar', 'Abrir a janela e seguir', 'Aumentar o som', 'Acelerar para chegar logo'],
    ['Defensiva', 'Ponto cego é a área que:', 'O motorista não vê pelos espelhos', 'Fica sem luz à noite', 'Tem radar escondido', 'Não tem placa'],
    ['Defensiva', 'Uma bola rola para a rua na sua frente. Você pensa:', 'Pode vir uma criança atrás: freio', 'Dá para chutar', 'Acelero antes que alguém apareça', 'Buzino e mantenho a velocidade'],
    ['Defensiva', 'Pneu com desgaste abaixo de 1,6 mm de sulco:', 'Deve ser trocado', 'Está ideal para chuva', 'Pode rodar mais um ano', 'Só serve para a frente'],
    ['Socorro', 'O telefone do SAMU é:', '192', '190', '193', '199'],
    ['Socorro', 'O telefone dos Bombeiros é:', '193', '190', '192', '181'],
    ['Socorro', 'Qual é a primeira atitude ao encontrar um acidente?', 'Sinalizar o local, sem se arriscar', 'Tirar fotos', 'Retirar as pessoas dos carros', 'Dar água aos feridos'],
    ['Socorro', 'O motociclista caiu e está de capacete. Você:', 'Não tira o capacete e chama o socorro', 'Tira o capacete depressa', 'Pede para ele levantar', 'Dá um copo de água'],
    ['Socorro', 'O triângulo de segurança deve ficar a pelo menos:', '30 metros', '2 metros', '5 metros', '10 metros'],
    ['Socorro', 'Ao ligar para a emergência, o mais importante é dizer:', 'O local, o número de feridos e como eles estão', 'Quem teve a culpa', 'A placa e a cor dos carros', 'O seu time do coração'],
    ['Mecânica', 'A luz do óleo acendeu no painel. O que fazer?', 'Parar em local seguro e desligar o motor', 'Seguir até a próxima cidade', 'Acelerar para ela apagar', 'Ligar o ar-condicionado'],
    ['Mecânica', 'Os pneus devem ser calibrados:', 'Frios, com a pressão do manual', 'Quentes, com qualquer pressão', 'Só quando furam', 'Uma vez por ano'],
    ['Motos', 'Na moto, o capacete é obrigatório para:', 'Quem pilota e quem vai na garupa', 'Só quem pilota', 'Só em rodovia', 'Só em dia de chuva'],
    ['Motos', 'O farol da moto deve ficar aceso:', 'De dia e de noite', 'Só de noite', 'Só na chuva', 'Só no túnel'],
    ['Motos', 'Criança só pode ir na garupa da moto a partir de:', '10 anos', '5 anos', '7 anos', '3 anos']
  ],
  D: [
    ['Ônibus', 'Quando o ônibus pode sair do ponto?', 'Com as portas fechadas e ninguém subindo ou descendo', 'Assim que o último pisar no degrau', 'Com a porta aberta, se for devagar', 'Quando o passageiro mandar'],
    ['Ônibus', 'Em descida longa, o motorista deve:', 'Usar o freio-motor, com a marcha engatada', 'Descer em ponto morto', 'Ficar com o pé no freio o tempo todo', 'Desligar o motor'],
    ['Ônibus', 'Descer em ponto morto é perigoso porque:', 'O veículo perde o freio-motor', 'Gasta mais combustível', 'Acende o farol', 'Esvazia os pneus'],
    ['Ônibus', 'Nas curvas, a parte de trás do ônibus:', 'Passa mais por dentro que a da frente', 'Segue igual à da frente', 'Levanta do chão', 'Não se mexe'],
    ['Ônibus', 'A categoria D permite dirigir veículo de passageiros com:', 'Mais de 8 lugares, além do motorista', 'No máximo 5 lugares', 'Só 2 lugares', 'Apenas cargas'],
    ['Ônibus', 'O tacógrafo registra:', 'Velocidade, distância e tempo', 'A conversa dos passageiros', 'O nível do óleo', 'O preço da passagem'],
    ['Ônibus', 'Os pontos cegos do ônibus são:', 'Maiores que os do carro', 'Menores que os do carro', 'Iguais aos da moto', 'Inexistentes'],
    ['Ônibus', 'Ao parar para o embarque, o motorista deve:', 'Encostar junto ao meio-fio', 'Parar no meio da rua', 'Parar na faixa de pedestres', 'Abrir a porta em movimento'],
    ['Ônibus', 'Um veículo pesado, em relação ao carro, precisa de:', 'Mais espaço para parar', 'Menos espaço para parar', 'O mesmo espaço', 'Nenhum espaço']
  ],
  N: [
    ['Navegação', 'Boreste é o lado:', 'Direito, para quem olha para a proa', 'Esquerdo, para quem olha para a proa', 'De trás', 'Da âncora'],
    ['Navegação', 'A parte da frente do barco se chama:', 'Proa', 'Popa', 'Convés', 'Quilha'],
    ['Navegação', 'Dois barcos a motor vêm proa com proa. Cada um deve:', 'Guinar para boreste', 'Guinar para bombordo', 'Acelerar', 'Desligar as luzes'],
    ['Navegação', 'A luz de bombordo é:', 'Vermelha', 'Verde', 'Azul', 'Amarela'],
    ['Navegação', 'Quantos coletes o barco deve ter?', 'Um para cada pessoa a bordo', 'Um só, para o comandante', 'Dois no total', 'Nenhum, em dia de sol'],
    ['Navegação', 'Perto de banhistas, a lancha deve:', 'Manter distância e não entrar na área deles', 'Passar rápido para não atrapalhar', 'Buzinar e atravessar', 'Fazer ondas'],
    ['Navegação', 'O tempo fechou no meio do passeio. O certo é:', 'Voltar ou procurar abrigo', 'Seguir para o mar aberto', 'Tirar o colete', 'Desligar o rádio'],
    ['Navegação', 'Alguém caiu na água. Primeiro você:', 'Joga a boia e não perde a pessoa de vista', 'Acelera para longe', 'Pula sem colete', 'Desliga o rádio']
  ],
  V: [
    ['Voo', 'Pousos e decolagens são feitos, de preferência:', 'Contra o vento', 'A favor do vento', 'De lado para o vento', 'Só sem vento'],
    ['Voo', 'O estol acontece quando:', 'A asa perde a sustentação', 'O combustível acaba', 'O rádio falha', 'A porta abre'],
    ['Voo', 'Para sair do estol, o piloto deve:', 'Baixar o nariz e ganhar velocidade', 'Puxar o nariz para cima', 'Desligar o motor', 'Abrir a janela'],
    ['Voo', 'Quem autoriza a entrada na pista em aeroporto controlado?', 'A torre de controle', 'O passageiro da frente', 'O dono do hangar', 'Ninguém'],
    ['Voo', 'O chamado de emergência no rádio é:', 'Mayday, repetido três vezes', 'Alô, alô', 'Taxi, taxi', 'Bingo'],
    ['Voo', 'O altímetro mede:', 'A altitude', 'A velocidade do vento', 'O peso do avião', 'A temperatura do motor'],
    ['Voo', 'A lista de checagem deve ser feita:', 'Antes de cada voo', 'Uma vez por mês', 'Só quando chove', 'Só no primeiro voo'],
    ['Voo', 'O número pintado na cabeceira da pista indica:', 'A direção dela na bússola', 'O comprimento em metros', 'O ano da construção', 'A velocidade de pouso']
  ]
};
function sortear(r, grupo, n) { // n perguntas sem repetir; em 'g', os temas se misturam. Cada uma: { tema, p, ops, certa, placa }
  const l = PERG[grupo].slice(); for (let i = l.length - 1; i > 0; i--) { const k = r.int(i + 1); [l[i], l[k]] = [l[k], l[i]]; } let esc = l.slice(0, n);
  if (grupo === 'g') { esc = []; const por = {}; for (const q of l) { const t = q[0]; if ((por[t] || 0) >= (t === 'Placas' ? 3 : 2)) continue; por[t] = (por[t] || 0) + 1; esc.push(q); if (esc.length === n) break; } }
  return esc.map(q => { const ops = [2, 3, 4, 5].map(k => [q[k], k === 2]); for (let i = 3; i > 0; i--) { const k = r.int(i + 1); [ops[i], ops[k]] = [ops[k], ops[i]]; } return { tema: q[0], p: q[1], ops: ops.map(o => o[0]), certa: ops.findIndex(o => o[1]), placa: q[6] }; });
}
const PROVA = { g: [10, 7], D: [8, 6], N: [7, 5], V: [7, 5], recicla: [6, 4] }; // quantas perguntas e quantas precisa acertar

// ---------- faltas da prova prática: leve 1, média 2, grave 3, eliminatória reprova na hora; passa quem somar até 3 ----------
const PESO = { l: 1, m: 2, g: 3, e: 99 }, NIVEL = { l: 'Leve', m: 'Média', g: 'Grave', e: 'Eliminatória' };
const FALTAS = {
  espelho: ['l', 'Saiu sem conferir os espelhos'], saida: ['l', 'Saiu sem dar seta'], vel_m: ['m', 'Passou um pouco do limite'], pe: ['m', 'Parou no meio da pista de moto'], ponto: ['g', 'Passou direto pelo ponto'], objeto: ['m', 'Derrubou coisa na rua'], perdido: ['m', 'Errou o caminho'],
  cinto: ['g', 'Saiu sem o cinto (ou sem prender o capacete)'], seta: ['g', 'Virou sem dar a seta certa'], vel_g: ['g', 'Excesso de velocidade'], contra: ['g', 'Invadiu a contramão'], calcada: ['g', 'Subiu na calçada'], slalom: ['g', 'Errou o caminho do slalom'], prancha: ['g', 'Caiu da prancha'], oito: ['g', 'Saiu do desenho do oito'], cone_m: ['g', 'Derrubou um cone da pista'], curva: ['l', 'Abriu demais a curva'],
  vel_e: ['e', 'Velocidade muito acima do limite'], pare: ['e', 'Não parou na placa PARE'], vermelho: ['e', 'Avançou o sinal vermelho'], contramao: ['e', 'Andou na contramão'], batida: ['e', 'Provocou uma batida'], cone: ['e', 'Derrubou o cone da baliza'], tentativas: ['e', 'Não estacionou em três tentativas'], tempo: ['e', 'O tempo da baliza acabou']
};
const somar = l => l.reduce((s, f) => s + PESO[FALTAS[f][0]], 0), resultado = l => ({ pts: l.reduce((s, f) => s + (FALTAS[f][0] === 'e' ? 0 : PESO[FALTAS[f][0]]), 0), elim: l.filter(f => FALTAS[f][0] === 'e'), ok: somar(l) <= 3 });

// ---------- o terreno: fora da cidade, encostado na última rua. u = ao longo da rua, no sentido dos carros; v = para dentro do terreno ----------
const LU = 25, LV = 31, P = (S, u, v) => [S.o[0] + S.d[0] * u + S.fora[0] * v, S.o[1] + S.d[1] * u + S.fora[1] * v], uv = (S, x, z) => { const a = x - S.o[0], b = z - S.o[1]; return [a * S.d[0] + b * S.d[1], a * S.fora[0] + b * S.fora[1]]; }, no = (S, p, q) => [S.no[0] + S.d[0] * p - S.fora[0] * q, S.no[1] + S.d[1] * p - S.fora[1] * q], rumo = S => Math.atan2(S.d[1], S.d[0]);
const NOS = [[0, 0], [0, 1], [1, 1], [1, 2], [0, 2], [-1, 2], [-1, 1], [-1, 0]]; // esquinas do percurso, com curva para os dois lados, PARE e semáforo
function terrenos(CD) { // todos os terrenos possíveis, do melhor para o pior
  const A = MA(), N = CD.N, rc = A.rc, meio = CD.CELL / 2, l = [], F = WF.Fisica, sp = CD.spawn || { x: 0, z: 0 };
  for (let i = 0; i < N; i++) { if (i > 0) { l.push({ o: [rc(i) + meio, CD.INI], d: [-1, 0], fora: [0, -1], no: [i, 0] }, { o: [CD.FIM, rc(i) + meio], d: [0, -1], fora: [1, 0], no: [N, i] }); } if (i < N - 1) l.push({ o: [rc(i) + meio, CD.FIM], d: [1, 0], fora: [0, 1], no: [i + 1, N] }, { o: [CD.INI, rc(i) + meio], d: [0, 1], fora: [-1, 0], no: [0, i + 1] }); }
  const longe = (S, x, z, m) => { const [u, v] = uv(S, x, z); return Math.abs(u) > LU + m || v < -m || v > LV + m; }, out = [];
  for (const S of l) { let ruim = 0; for (let u = -LU - 1; u <= LU + 1 && !ruim; u += 2.6) for (let v = 1; v <= LV; v += 2.5) { const [x, z] = P(S, u, v); if (A.bate(CD, x, z, 1.2) || A.alturaMorro(CD, x, z) > .05 || F && F.agua(CD, x, z) || CD.praia && x > CD.FIM || CD.rodovia && A.noAsfalto(CD, x, z, 1) || (CD.comunidades || []).some(c => (c.rua || []).some(([a, b, e, g]) => x > Math.min(a, e) - 5 && x < Math.max(a, e) + 5 && z > Math.min(b, g) - 5 && z < Math.max(b, g) + 5))) { ruim = 1; break; } }
    if (ruim || (CD.lugares || []).some(q => !longe(S, q.bx, q.bz, 7)) || (CD.festas || []).some(q => !longe(S, q.x, q.z, 16)) || (CD.postes || []).some(q => !longe(S, q[0], q[1], -1))) continue;
    const arv = (CD.arvores || []).filter(q => !longe(S, q[0], q[1], 1.5)).length, cam = NOS.map(([p, q]) => no(S, p, q)).map(([a, b]) => [rc(a), rc(b)]), mexe = (CD.lugares || []).filter(q => q.tipo === 'extra' && cam.some(c => hyp(c[0] - q.bx, c[1] - q.bz) < 26)).length; out.push({ ...S, arv, nota: arv * 500 + mexe * 300 + hyp(S.o[0] - sp.x, S.o[1] - sp.z) }); }
  return out.sort((a, b) => a.nota - b.nota);
}
const lugar = CD => { const l = terrenos(CD)[0]; return l || { o: [CD.INI, MA().rc(Math.floor(CD.N / 2)) + CD.CELL / 2], d: [0, 1], fora: [-1, 0], no: [0, Math.floor(CD.N / 2) + 1], arv: 0, aperto: 1 }; };

// ---------- caminhos ----------
const FX = 2.3, R0 = 7.5; // os mesmos do trânsito
function fecharLinha(l, passo) { // [x, z, zona, tol, tipo] → pontos igualmente espaçados com direção e distância
  const out = [], tot = [0]; for (let i = 1; i < l.length; i++) tot.push(tot[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); let k = 1; for (let s = 0; s <= tot[tot.length - 1]; s += passo) { while (k < l.length - 1 && tot[k] < s) k++; const a = l[k - 1], b = l[k], q = tot[k] > tot[k - 1] ? (s - tot[k - 1]) / (tot[k] - tot[k - 1]) : 0; out.push({ x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, h: 0, s, zona: a[2], tol: a[3], tipo: a[4] }); }
  for (let i = 0; i < out.length; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]; out[i].h = Math.atan2(b.z - a.z, b.x - a.x); } return out;
}
function rota(CD, S, op) { // o percurso na rua: { pts, cruz: [{ x, z, dx, dz, dl, i, j, sem, vira, s }], paradas }
  const rc = MA().rc, l = [], pw = (u, v, z) => { const p = P(S, u, v); l.push([p[0], p[1], z || 0]); }, suave = q => (1 - Math.cos(Math.PI * q)) / 2, cruz = [], nos = [[-1, 0], ...NOS, [0, 0]].map(([p, q]) => no(S, p, q));
  pw(-12, 6); pw(-4, 6); for (let q = 0; q <= 1.001; q += .1) pw(-4 + 15 * q, 6 - 11.7 * suave(q));
  for (let k = 1; k < nos.length - 1; k++) { const a = nos[k - 1], b = nos[k], c = nos[k + 1], dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]), ex = Math.sign(c[0] - b[0]), ez = Math.sign(c[1] - b[1]), x = rc(b[0]), z = rc(b[1]), cr = dx * ez - dz * ex; const fx = (h, u, w) => [x + h[0] * u - h[1] * w, z + h[1] * u + h[0] * w], A = [dx, dz], B = [ex, ez];
    if (k > 1) l.push([...fx(A, -58, FX), 1]); l.push([...fx(A, -15, FX), 2]); const p0 = fx(A, -R0, FX), p2 = fx(B, R0, FX), p1 = cr ? [dx ? fx(B, 0, FX)[0] : p0[0], dz ? fx(B, 0, FX)[1] : p0[1]] : null; l.push([...p0, 2]);
    if (cr) for (let q = .1; q < 1; q += .1) { const w = 1 - q; l.push([w * w * p0[0] + 2 * w * q * p1[0] + q * q * p2[0], w * w * p0[1] + 2 * w * q * p1[1] + q * q * p2[1], 2]); } l.push([...p2, 2]); if (k < nos.length - 2) l.push([...fx(B, 15, FX), 1]);
    cruz.push({ x, z, dx, dz, dl: dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3, i: b[0], j: b[1], sem: (b[0] + b[1]) % 2 === 0, vira: cr > 0 ? 'd' : cr < 0 ? 'e' : 0, k: cruz.length }); }
  for (let q = 0; q <= 1.001; q += .1) pw(-24 + 14 * q, -5.7 + 11.7 * suave(q)); pw(-3, 6);
  const pts = fecharLinha(l, 2.5); let i = 0; for (const c of cruz) { let m = 1e9, mi = i; for (let q = i; q < Math.min(pts.length, i + 80); q++) { const d = hyp(pts[q].x - c.x, pts[q].z - c.z); if (d < m) { m = d; mi = q; } } c.s = pts[mi].s; i = mi + 4; }
  return { pts, cruz, paradas: op && op.paradas ? [1, 5].map(k => cruz[k].s + 34) : [], len: pts[pts.length - 1].s };
}
const CONES_M = [-2, 4, 10, 16]; // slalom
function pista(S) { // a pista da moto: slalom, volta, prancha e oito
  const l = [], pw = (u, v, tol, tipo) => { const p = P(S, u, v); l.push([p[0], p[1], 0, tol, tipo]); }, arco = (cu, cv, r, a, b, tol, tipo) => { for (let q = 0; q <= 1.001; q += .08) pw(cu + Math.cos(a + (b - a) * q) * r, cv + Math.sin(a + (b - a) * q) * r, tol, tipo); }, Q = Math.PI;
  for (let u = -9; u <= 18; u += .75) pw(u, 27 + (u < -5 ? 0 : u > 17 ? 0 : 1.9 * Math.cos(Q * (u + 2) / 6)), u < -5 ? 3 : 2.3, 'slalom'); arco(18, 23.25, 3.75, Q / 2, -Q / 2, 3.4, 'curva'); pw(16, 19.5, .75, 'prancha'); pw(8, 19.5, .75, 'prancha'); pw(7.4, 19.5, 3, 'curva'); pw(2, 19.5, 3, 'curva'); arco(1.2, 14.3, 5.2, Q / 2, Q, 3, 'curva');
  arco(.5, 8.5, 4.5, Q, Q * 2, 2.1, 'oito'); arco(9.5, 8.5, 4.5, Q, -Q, 2.1, 'oito'); arco(.5, 8.5, 4.5, 0, Q, 2.1, 'oito'); pw(-4, 6, 3, 'fim'); pw(-4, 2.5, 3, 'fim'); return { pts: fecharLinha(l, 1), cones: CONES_M.map(u => P(S, u, 27)) };
}
const VAGA = { u: 8.5, v: 14.6, l: 4.6, w: 1.75 }; // meia medida da vaga
const conesBaliza = S => [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]].map(([a, b]) => P(S, VAGA.u + a * (VAGA.l + .35), VAGA.v + b * (VAGA.w + (b > 0 ? .5 : .15))));
function achar(pts, i, x, z, antes, depois) { let m = 1e9, mi = i; for (let k = Math.max(0, i - antes); k <= Math.min(pts.length - 1, i + depois); k++) { const d = hyp(pts[k].x - x, pts[k].z - z); if (d < m - 1e-6) { m = d; mi = k; } } return { i: mi, d: m }; }

// ---------- quem corrige: cada um tem passo(dt, v, env); env = { seta, verde(c), falta(id), evento(nome, dado) } ----------
function corrigirRua(R) {
  const o = { i: 0, kc: 0, R, tVel: 0, tCon: 0, tCal: 0, tPer: 0, esp: 0, fim: 0, parada: 0, tPar: 0 }, dim = v => (WF.Transito ? WF.Transito.dim(v) : [2.7, 1.2]);
  o.passo = (dt, v, env) => { if (o.fim) return; const q = achar(R.pts, o.i, v.x, v.z, 3, 14), p = R.pts[q.i], vel = Math.abs(v.vel); o.i = q.i; o.d = q.d; const e = -(v.x - p.x) * Math.sin(p.h) + (v.z - p.z) * Math.cos(p.h); o.e = e;
    if (q.d > 17) { if ((o.tPer += dt) > 2.5) { o.tPer = 0; env.falta('perdido'); env.evento('perdido', p); } return; } o.tPer = 0; const c = R.cruz[o.kc], HL = dim(v)[0];
    if (c) { const ad = (c.x - v.x) * c.dx + (c.z - v.z) * c.dz, fr = ad - HL; o.frente = fr; if (fr < 52 && !c.avisou) { c.avisou = 1; env.evento('chegando', c); } if (fr > 9.8 && fr < 26 && vel < .9) { c.parou = 1; o.esp += dt; } else if (vel > 2) o.esp = 0;
      if (fr < 10.2 && !c.linha && fr > -12) { c.linha = 1; if (c.sem) { if (!env.verde(c)) env.falta('vermelho'); } else if (!c.parou) env.falta('pare'); else env.evento('parou', c); if (c.vira && env.seta !== c.vira) env.falta('seta'); }
      if (p.s > c.s + 9) { o.kc++; o.esp = 0; env.evento('passou', c); } }
    const vk = vel * KMH, LM = env.limite || LIMITE; if (vk > LM + 5) { if ((o.tVel += dt) > 1.3) { env.falta(vk > 100 ? 'vel_e' : vk > LM + 15 ? 'vel_g' : 'vel_m'); o.tVel = -6; } } else if (o.tVel > 0) o.tVel = 0; else o.tVel = Math.min(0, o.tVel + dt);
    if (p.zona === 1 && e < -3.4 && e > -9.8) { o.tCon += dt; if (o.tCon > .9 && !o.con) { o.con = 1; env.falta('contra'); } if (o.tCon > 4) { o.tCon = -9; env.falta('contramao'); } } else if (p.zona === 1 && e > -2.6) { o.tCon = 0; o.con = 0; }
    if (p.zona === 1 && (e > 5.9 || e < -10.4)) { if ((o.tCal += dt) > .4) { o.tCal = -5; env.falta('calcada'); } } else if (o.tCal > 0) o.tCal = 0; else o.tCal = Math.min(0, o.tCal + dt);
    const pa = R.paradas[o.parada]; if (pa !== undefined) { if (Math.abs(p.s - pa) < 6.5 && vel < .6) { if ((o.tPar += dt) > 2) { o.tPar = 0; o.parada++; env.evento('parada', o.parada); } } else if (p.s > pa + 9) { o.parada++; o.tPar = 0; env.falta('ponto'); } }
    if (!o.avEst && q.i >= R.pts.length - 11) { o.avEst = 1; env.evento('estacione'); } if (q.i >= R.pts.length - 5) { o.chegou = 1; if (vel < .8) { o.fim = 1; env.evento('fim'); } } }; return o;
}
function dentro(S, v, d) { // quantos cantos do veículo estão dentro da vaga
  const c = Math.cos(v.h), s = Math.sin(v.h); let n = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = uv(S, v.x + c * d[0] * a - s * d[1] * b, v.z + s * d[0] * a + c * d[1] * b); if (Math.abs(q[0] - VAGA.u) < VAGA.l + .2 && Math.abs(q[1] - VAGA.v) < VAGA.w + .2) n++; } return n;
}
function corrigirBaliza(S, tempo) {
  const o = { t: tempo || 150, tent: 1, tOk: 0, n: 0, entrou: 0, fim: 0, i: 0 }; o.passo = (dt, v, env) => { if (o.fim) return; const d = WF.Transito ? WF.Transito.dim(v) : [2.7, 1.18]; o.n = dentro(S, v, d); if (Math.abs(v.vel) > .5) o.on = 1; if (o.on) o.t -= dt; o.ang = Math.abs(giro(v.h - rumo(S)));
    if (o.n >= 2) o.entrou = 1; else if (!o.n && o.entrou) { o.entrou = 0; o.tent++; if (o.tent > 3) { o.fim = 1; env.falta('tentativas'); return env.evento('fim'); } env.evento('tentativa', o.tent); }
    if (o.n === 4 && o.ang < .24) { if (Math.abs(v.vel) < .4) { if ((o.tOk += dt) > .8) { o.fim = 1; env.evento('fim'); } } else o.tOk = 0; } else o.tOk = 0; if (o.t <= 0 && !o.fim) { o.fim = 1; env.falta('tempo'); env.evento('fim'); } }; return o;
}
function corrigirPista(PI) {
  const o = { i: 0, tFal: {}, tPe: 0, fim: 0, on: 0, R: PI }; o.passo = (dt, v, env) => { if (o.fim) return; const q = achar(PI.pts, o.i, v.x, v.z, 2, 5), p = PI.pts[q.i], vel = Math.abs(v.vel); if (q.i !== o.i && p.tipo !== o.tipo) { o.tipo = p.tipo; env.evento('trecho', p.tipo); } o.i = q.i; o.d = q.d; if (vel > 2) o.on = 1; for (const k in o.tFal) o.tFal[k] -= dt;
    if (q.d > p.tol && !(o.tFal[p.tipo] > 0)) { o.tFal[p.tipo] = 4; if (FALTAS[p.tipo]) env.falta(p.tipo); } if (q.d > 9) { if ((o.tPer = (o.tPer || 0) + dt) > 1.5) { o.tPer = 0; env.evento('perdido', p); } } else o.tPer = 0;
    if (o.on && vel < .8 && p.tipo !== 'fim') { if ((o.tPe += dt) > .8) { o.tPe = -5; env.falta('pe'); } } else if (o.tPe > 0) o.tPe = 0; else o.tPe = Math.min(0, o.tPe + dt); if (q.i >= PI.pts.length - 3) { o.fim = 1; env.evento('fim'); } }; return o;
}

// ---------- exame de vista e reflexo ----------
const LETRAS = 'CDEFLOPTZH'; function vista(r) { return [52, 36, 25, 17].map(tam => { const l = []; while (l.length < 4) { const c = LETRAS[r.int(LETRAS.length)]; if (!l.includes(c)) l.push(c); } return { tam, certa: r.int(4), ops: l }; }); }
const passouVista = (certas, tempos) => certas >= 3 && tempos.length === 3 && tempos.reduce((a, b) => a + b, 0) / 3 <= .75;

WF.Autoescola = { NOME, CATS, PROV, VALE, LIM_PROV, LIM_PTS, PRAZO, LIMITE, KMH, LU, LV, catDe, padrao, dia, pode, pontos, limite, conceder, reciclar, renovar, habil, cobre, preco, etapas, proxima, PLACAS, placa, MODULOS, PERG, PROVA, sortear, FALTAS, NIVEL, PESO, resultado, terrenos, lugar, P, uv, no, rumo, rota, pista, VAGA, conesBaliza, dentro, corrigirRua, corrigirBaliza, corrigirPista, vista, passouVista };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Autoescola;
})(typeof window !== 'undefined' ? window : globalThis);
