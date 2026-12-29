import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_ERROS, ErroApp, criarErro, paraErroApp, textoDetalhesTecnicos } from '../js/erros.js';

const CODIGOS = [
  'NUMERO_PONTO_INVALIDO', 'SEM_CONEXAO', 'TEMPO_ESGOTADO', 'HTTP_ERRO',
  'RESPOSTA_INVALIDA', 'API_RECUSOU', 'POSICAO_INVALIDA', 'ROTA_DESCONHECIDA',
  'MAPA_INDISPONIVEL', 'LOCALIZACAO_NEGADA', 'LOCALIZACAO_INDISPONIVEL', 'ERRO_INESPERADO',
];

test('o catálogo tem todos os códigos e cada um tem textos', () => {
  for (const codigo of CODIGOS) {
    const e = criarErro(codigo, {});
    assert.ok(e instanceof ErroApp, codigo);
    assert.ok(e instanceof Error, codigo);
    assert.equal(e.codigo, codigo);
    assert.ok(e.titulo.length > 0, codigo);
    assert.ok(e.explicacao.length > 0, codigo);
    assert.ok(e.oQueFazer.length > 0, codigo);
    assert.ok(e.ocorridoEm instanceof Date, codigo);
  }
  assert.deepEqual(Object.keys(CATALOGO_ERROS).sort(), [...CODIGOS].sort());
});

test('API_RECUSOU repete a mensagem do servidor', () => {
  const e = criarErro('API_RECUSOU', { mensagemServidor: 'O ponto de parada informada não existe' });
  assert.match(e.explicacao, /O ponto de parada informada não existe/);
  assert.equal(e.detalhes.mensagemServidor, 'O ponto de parada informada não existe');
});

test('API_RECUSOU sem mensagem diz que o motivo não foi informado', () => {
  const e = criarErro('API_RECUSOU', { mensagemServidor: '  ' });
  assert.match(e.explicacao, /sem informar o motivo/);
});

test('API_RECUSOU orienta conforme a operação', () => {
  assert.match(criarErro('API_RECUSOU', { operacao: 'previsoes' }).oQueFazer, /número do ponto/);
  assert.match(criarErro('API_RECUSOU', { operacao: 'posicao' }).oQueFazer, /sem sinal de localização/);
});

test('HTTP_ERRO mostra o código HTTP', () => {
  const e = criarErro('HTTP_ERRO', { statusHttp: 503 });
  assert.match(e.explicacao, /503/);
});

test('TEMPO_ESGOTADO mostra o tempo limite em segundos', () => {
  const e = criarErro('TEMPO_ESGOTADO', { tempoLimiteMs: 15000 });
  assert.match(e.explicacao, /15 segundos/);
});

test('código desconhecido vira ERRO_INESPERADO', () => {
  const e = criarErro('NAO_EXISTE');
  assert.equal(e.codigo, 'ERRO_INESPERADO');
  assert.match(e.explicacao, /NAO_EXISTE/);
});

test('paraErroApp mantém ErroApp e converte outros erros', () => {
  const original = criarErro('SEM_CONEXAO');
  assert.equal(paraErroApp(original), original);
  const convertido = paraErroApp(new TypeError('x is not a function'));
  assert.equal(convertido.codigo, 'ERRO_INESPERADO');
  assert.match(convertido.explicacao, /x is not a function/);
  assert.equal(paraErroApp('texto solto').codigo, 'ERRO_INESPERADO');
});

test('textoDetalhesTecnicos lista código, momento e detalhes', () => {
  const e = criarErro('HTTP_ERRO', { operacao: 'previsoes', statusHttp: 503 });
  const texto = textoDetalhesTecnicos(e);
  const linhas = texto.split('\n');
  assert.equal(linhas[0], 'Código: HTTP_ERRO');
  assert.match(linhas[1], /^Momento: \d{4}-\d{2}-\d{2}T/);
  assert.ok(linhas.includes('operacao: previsoes'));
  assert.ok(linhas.includes('statusHttp: 503'));
});
