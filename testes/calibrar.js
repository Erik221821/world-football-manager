// Uso: node testes/calibrar.js  -> médias de calibragem do motor (seção 6.3)
const M = require('../js/motor.js'); require('../js/dados.js');
const { Calibragem } = require('../js/calibragem.js');
const c = Calibragem.rodar(+process.argv[2] || 1000);
console.table(c.linhas.map(l => ({ Indicador: l.nome, Valor: l.valor, Meta: l.meta, OK: l.ok ? 'sim' : 'NÃO' })));
console.log('tempo', c.ms + 'ms');
