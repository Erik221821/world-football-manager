/* SALA LOCAL: entrega as páginas do jogo e repassa os recados entre os aparelhos da mesma rede. Não usa internet, não guarda nada e não
   instala nada. Feche a janela para desligar. Uso: node servidor.js [porta] */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const RAIZ = path.resolve(__dirname, '..'), PORTA = +process.argv[2] || 8123, CODIGO = process.env.WFM_CODIGO || String(crypto.randomInt(1000, 10000)), MAX = 48 * 1048576;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.json': 'application/json' };
const privado = ip => /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd]|fe80)/i.test(ip), limpa = ip => String(ip || '').replace(/^::ffff:/, ''), daqui = ip => !process.env.WFM_EXIGE && /^127\.|^::1$/.test(ip);
const enderecos = () => Object.entries(os.networkInterfaces()).flatMap(([n, v]) => (v || []).filter(x => x.family === 'IPv4' && !x.internal && privado(x.address) && !x.address.startsWith('169.')).map(x => ({ n, ip: x.address }))).sort((a, b) => /virtual|vether|wsl|vmware|docker/i.test(a.n) - /virtual|vether|wsl|vmware|docker/i.test(b.n)).map(x => `http://${x.ip}:${PORTA}`);
const hostOk = h => { const m = /^(localhost|\d{1,3}(?:\.\d{1,3}){3}|\[::1\])(?::(\d+))?$/.exec(h || ''); return !!m && (+m[2] || 80) === PORTA; }; // só por endereço: outro site não consegue se passar pelo jogo
const srv = http.createServer((q, r) => {
  const nega = (c, t) => { r.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8' }); r.end(t); };
  if (!privado(limpa(q.socket.remoteAddress)) || !hostOk(q.headers.host)) return nega(403, 'Só na rede local.'); if (q.method !== 'GET' && q.method !== 'HEAD') return nega(405, 'Não.');
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (e) { return nega(400, 'Endereço inválido.'); } if (p === '/') p = '/index.html';
  const f = path.resolve(RAIZ, '.' + p), rel = path.relative(RAIZ, f).replace(/\\/g, '/'), tipo = TIPOS[path.extname(f).toLowerCase()];
  if (!tipo || !(rel === 'index.html' || /^(css|js|lib|escudos|fotos|img)\//.test(rel)) || rel.includes('..')) return nega(404, 'Não encontrado.'); // só arquivos do jogo
  fs.readFile(f, (e, b) => { if (e) return nega(404, 'Não encontrado.'); if (rel === 'index.html') b = Buffer.from(b.toString('utf8').replace("connect-src https://0.peerjs.com wss://0.peerjs.com", `connect-src 'self' ws://${q.headers.host}`)); r.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' }); r.end(q.method === 'HEAD' ? undefined : b); });
});
const gente = new Map(), erros = new Map(); let prox = 1, mestre = null;
const quadro = (op, b) => { const n = b.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10); if (n >= 65536) { h[0] = 128 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } return [h, b]; };
const manda = (g, b, op) => { if (g.s.destroyed) return; g.s.cork(); for (const x of quadro(op || 1, b)) g.s.write(x); g.s.uncork(); }, diz = (g, o) => manda(g, Buffer.from('0\n' + JSON.stringify(o)));
const lista = () => { const v = [...gente.values()].filter(g => g.dentro).map(g => ({ id: g.id, nome: g.nome, mestre: g === mestre })); for (const g of gente.values()) if (g.dentro) diz(g, { t: 'gente', lista: v }); };
function sair(g) { if (!gente.delete(g.id)) return; g.s.destroy(); if (g === mestre) mestre = null; if (g.dentro) { console.log(`- ${g.nome} saiu`); lista(); } }
function chegou(g, b) {
  if (!g.dentro) {
    let o; try { o = JSON.parse(b.toString('utf8')); } catch (e) { return sair(g); } const local = daqui(g.ip), er = erros.get(g.ip) || { n: 0, t: 0 }; if (Date.now() - er.t > 60000) er.n = 0;
    if (!local && (er.n >= 8 || String(o.codigo) !== CODIGO)) { er.n++; er.t = Date.now(); erros.set(g.ip, er); return diz(g, { t: 'erro', msg: er.n >= 8 ? 'Muitas tentativas. Espere um minuto.' : 'Código errado. Veja o código na tela do computador.' }); }
    g.nome = String(o.nome || 'Amigo').replace(/[<>"&]/g, '').slice(0, 20); g.dentro = true; if (o.mestre && local && !mestre) mestre = g; console.log(`+ ${g.nome} entrou`);
    diz(g, { t: 'voce', id: g.id, mestre: g === mestre, codigo: local ? CODIGO : '', enderecos: local ? enderecos() : [] }); return lista();
  }
  const i = b.indexOf(10); if (i < 0 || i > 40) return; let para = b.toString('latin1', 0, i); const leve = para[0] === '~'; if (leve) para = para.slice(1); const out = Buffer.concat([Buffer.from(g.id + '\n'), b.subarray(i + 1)]);
  for (const x of gente.values()) if (x !== g && x.dentro && (para === '*' || para === x.id || para === 'm' && x === mestre || para.includes(',') && para.split(',').includes(x.id))) if (!leve || x.s.writableLength < 120000) manda(x, out); // foto de jogo atrasada é descartada
}
srv.on('upgrade', (q, s) => {
  const ip = limpa(s.remoteAddress), org = q.headers.origin || ''; s.on('error', () => {}); if (!privado(ip) || !hostOk(q.headers.host) || org !== 'http://' + q.headers.host || q.url !== '/sala' || !q.headers['sec-websocket-key'] || gente.size >= 16) return s.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); s.setNoDelay(true);
  const g = { id: 'd' + prox++, s, ip, vivo: Date.now(), dentro: false, nome: '' }; gente.set(g.id, g); let partes = [], tam = 0, msg = [], mt = 0; // junta os pedaços sem copiar tudo a cada chegada
  const junto = () => { if (partes.length > 1) partes = [Buffer.concat(partes)]; return partes[0]; };
  s.on('data', d => {
    partes.push(d); tam += d.length; g.vivo = Date.now(); if (g.falta && tam < g.falta) return; g.falta = 0;
    while (tam >= 2) {
      const b = junto(), fim = b[0] & 128, op = b[0] & 15; let n = b[1] & 127, h = 2; if (!(b[1] & 128)) return sair(g); if (n === 126) { if (tam < 4) return; n = b.readUInt16BE(2); h = 4; } else if (n === 127) { if (tam < 10) return; n = Number(b.readBigUInt64BE(2)); h = 10; }
      if (n > MAX || mt + n > MAX || !g.dentro && n > 2000) return sair(g); if (tam < h + 4 + n) { g.falta = h + 4 + n; return; } const k = b.subarray(h, h + 4), c = Buffer.from(b.subarray(h + 4, h + 4 + n)); for (let i = 0; i < n; i++) c[i] ^= k[i & 3]; partes = [b.subarray(h + 4 + n)]; tam -= h + 4 + n;
      if (op === 8) return sair(g); if (op === 9) { manda(g, c, 10); continue; } if (op === 10) continue; msg.push(c); mt += n; if (fim) { const m = msg.length > 1 ? Buffer.concat(msg) : msg[0]; msg = []; mt = 0; chegou(g, m); }
    }
  }); s.on('close', () => sair(g)); s.on('end', () => sair(g));
});
setInterval(() => { for (const g of gente.values()) { if (Date.now() - g.vivo > 30000) sair(g); else manda(g, Buffer.alloc(0), 9); } }, 8000).unref();
srv.on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'A sala já está aberta em outra janela. Feche a outra ou use aquela.' : 'Não deu para abrir a sala: ' + e.message); process.exit(1); });
srv.listen(PORTA, process.env.WFM_SO_AQUI ? '127.0.0.1' : '0.0.0.0', () => {
  console.log(`\n  WORLD FOOTBALL MANAGER - JOGAR COM AMIGOS\n\n  Neste computador:  http://localhost:${PORTA}\n  No celular (mesmo Wi-Fi), abra no navegador:\n${enderecos().map(x => '     ' + x + '/?sala=' + CODIGO).join('\n') || '     (nenhuma rede encontrada: ligue o Wi-Fi)'}\n\n  CODIGO DA SALA:  ${CODIGO}\n  (ou aponte a camera do celular para o codigo QR que aparece na tela do jogo)\n\n  Deixe esta janela aberta enquanto jogam. Feche para terminar.\n`);
});
