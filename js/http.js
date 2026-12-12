import { criarErro } from './erros.js';
import { TEMPO_LIMITE_MS } from './config.js';

function estaOnlinePadrao() {
  return !(typeof navigator !== 'undefined' && navigator.onLine === false);
}

export async function postarFormulario(url, campos, opcoes = {}) {
  const fetchFn = opcoes.fetchFn || globalThis.fetch;
  const tempoLimiteMs = opcoes.tempoLimiteMs || TEMPO_LIMITE_MS;
  const estaOnline = opcoes.estaOnline || estaOnlinePadrao;
  const operacao = opcoes.operacao || 'desconhecida';

  if (!estaOnline()) {
    throw criarErro('SEM_CONEXAO', { operacao, url, motivo: 'o navegador informa que está sem internet (navigator.onLine = false)' });
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), tempoLimiteMs);
  try {
    let resposta;
    try {
      resposta = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(campos).toString(),
        signal: controlador.signal,
        cache: 'no-store',
      });
    } catch (erro) {
      if (erro && erro.name === 'AbortError') {
        throw criarErro('TEMPO_ESGOTADO', { operacao, url, tempoLimiteMs });
      }
      throw criarErro('SEM_CONEXAO', { operacao, url, motivo: erro && erro.message ? erro.message : String(erro) });
    }

    if (!resposta.ok) {
      throw criarErro('HTTP_ERRO', { operacao, url, statusHttp: resposta.status });
    }

    let texto;
    try {
      texto = await resposta.text();
    } catch (erro) {
      if (erro && erro.name === 'AbortError') {
        throw criarErro('TEMPO_ESGOTADO', { operacao, url, tempoLimiteMs });
      }
      throw criarErro('SEM_CONEXAO', { operacao, url, motivo: erro && erro.message ? erro.message : String(erro) });
    }

    let json;
    try {
      json = JSON.parse(texto);
    } catch {
      throw criarErro('RESPOSTA_INVALIDA', { operacao, url, motivo: 'a resposta não é JSON', inicioResposta: texto.slice(0, 200) });
    }
    if (json === null || typeof json !== 'object' || Array.isArray(json)) {
      throw criarErro('RESPOSTA_INVALIDA', { operacao, url, motivo: 'a resposta não é um objeto JSON', inicioResposta: texto.slice(0, 200) });
    }
    return json;
  } finally {
    clearTimeout(temporizador);
  }
}
