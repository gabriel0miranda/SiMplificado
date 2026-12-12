import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postarFormulario } from '../js/http.js';
import { ErroApp } from '../js/erros.js';

function respostaFalsa(status, corpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => corpo,
  };
}

const online = () => true;

test('envia POST com corpo form-urlencoded e devolve o JSON', async () => {
  let chamada;
  const fetchFn = async (url, init) => {
    chamada = { url, init };
    return respostaFalsa(200, '{"status":"true","data":[]}');
  };
  const json = await postarFormulario('https://exemplo/rota', { qryIdPontoParada: '954' }, { fetchFn, estaOnline: online });
  assert.deepEqual(json, { status: 'true', data: [] });
  assert.equal(chamada.url, 'https://exemplo/rota');
  assert.equal(chamada.init.method, 'POST');
  assert.equal(chamada.init.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.equal(chamada.init.body, 'qryIdPontoParada=954');
  assert.equal(chamada.init.cache, 'no-store');
  assert.ok(chamada.init.signal);
});

test('sem internet: SEM_CONEXAO sem chamar o fetch', async () => {
  let chamou = false;
  const fetchFn = async () => { chamou = true; return respostaFalsa(200, '{}'); };
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: () => false }),
    (e) => e instanceof ErroApp && e.codigo === 'SEM_CONEXAO',
  );
  assert.equal(chamou, false);
});

test('falha de rede: SEM_CONEXAO com o motivo original', async () => {
  const fetchFn = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online, operacao: 'teste' }),
    (e) => e.codigo === 'SEM_CONEXAO' && e.detalhes.motivo === 'Failed to fetch' && e.detalhes.operacao === 'teste',
  );
});

test('demora além do limite: TEMPO_ESGOTADO', async () => {
  const fetchFn = (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => {
      const erro = new Error('aborted');
      erro.name = 'AbortError';
      reject(erro);
    });
  });
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online, tempoLimiteMs: 20 }),
    (e) => e.codigo === 'TEMPO_ESGOTADO' && e.detalhes.tempoLimiteMs === 20,
  );
});

test('HTTP 503: HTTP_ERRO com o status', async () => {
  const fetchFn = async () => respostaFalsa(503, 'Service Unavailable');
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
    (e) => e.codigo === 'HTTP_ERRO' && e.detalhes.statusHttp === 503,
  );
});

test('corpo que não é JSON: RESPOSTA_INVALIDA', async () => {
  const fetchFn = async () => respostaFalsa(200, '<html>manutenção</html>');
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
    (e) => e.codigo === 'RESPOSTA_INVALIDA' && e.detalhes.inicioResposta === '<html>manutenção</html>',
  );
});

test('JSON que não é objeto: RESPOSTA_INVALIDA', async () => {
  for (const corpo of ['null', '[1,2]', '"texto"', '42']) {
    const fetchFn = async () => respostaFalsa(200, corpo);
    await assert.rejects(
      postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
      (e) => e.codigo === 'RESPOSTA_INVALIDA',
      corpo,
    );
  }
});
