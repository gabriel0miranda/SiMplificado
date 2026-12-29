import { criarErro } from './erros.js';
import { postarFormulario } from './http.js';
import { URL_BASE_API, CAMINHO_PREVISOES, CAMINHO_POSICAO, CAMINHO_PONTOS_PROXIMOS } from './config.js';

export function verificarEnvelope(json, operacao) {
  if (typeof json.status !== 'string' && typeof json.status !== 'boolean') {
    throw criarErro('RESPOSTA_INVALIDA', { operacao, motivo: 'campo "status" ausente' });
  }
  if (json.status === 'true' || json.status === true) return;
  throw criarErro('API_RECUSOU', {
    operacao,
    statusServidor: String(json.status),
    mensagemServidor: typeof json.mensagem === 'string' ? json.mensagem : '',
  });
}

function textoOuNulo(valor) {
  if (valor === null || valor === undefined) return null;
  const texto = String(valor).trim();
  return texto === '' ? null : texto;
}

function numeroOuNulo(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
}

function classificarQualidade(texto) {
  if (texto === 'Tempo Real') return 'tempo-real';
  if (texto === 'Tabela Horária') return 'tabela-horaria';
  return 'desconhecida';
}

export function normalizarChegada(bruta) {
  if (bruta === null || typeof bruta !== 'object' || Array.isArray(bruta)) return null;
  const qualidadeTexto = textoOuNulo(bruta.Qualidade) || '';
  const numero = textoOuNulo(bruta.NumeroOnibus);
  return {
    qualidade: classificarQualidade(qualidadeTexto),
    qualidadeTexto,
    numeroOnibus: numero === '0' ? null : numero,
    horaPlanejada: textoOuNulo(bruta.HoraChegadaPlanejada),
    horaPrevista: textoOuNulo(bruta.HoraChegadaPrevista),
    minutos: numeroOuNulo(bruta.PrevisaoChegada),
  };
}

export function normalizarPrevisoes(json) {
  verificarEnvelope(json, 'previsoes');
  if (!Array.isArray(json.data)) {
    throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: 'campo "data" não é uma lista' });
  }
  return json.data.map((item, indice) => {
    if (item === null || typeof item !== 'object') {
      throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: `item ${indice} não é um objeto` });
    }
    const linha = textoOuNulo(item.Linha);
    if (linha === null) {
      throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: `item ${indice} sem o campo "Linha"` });
    }
    return {
      linha,
      destino: textoOuNulo(item.Destino) || 'destino não informado',
      proximo: normalizarChegada(item.Proximo),
      seguinte: normalizarChegada(item.Seguinte),
    };
  });
}

export async function buscarPrevisoes(numeroPonto, opcoes = {}) {
  const json = await postarFormulario(
    URL_BASE_API + CAMINHO_PREVISOES,
    { qryIdPontoParada: numeroPonto },
    { ...opcoes, operacao: 'previsoes' },
  );
  return normalizarPrevisoes(json);
}

export function normalizarPosicao(json) {
  verificarEnvelope(json, 'posicao');
  if (!Array.isArray(json.data) || json.data.length === 0) {
    throw criarErro('RESPOSTA_INVALIDA', { operacao: 'posicao', motivo: 'campo "data" vazio ou ausente' });
  }
  const v = json.data[0] || {};
  const posicao = v.Posicao || {};
  const latitude = numeroOuNulo(posicao.Latitude);
  const longitude = numeroOuNulo(posicao.Longitude);
  if (latitude === null || longitude === null) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: 'latitude ou longitude ausente' });
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: `coordenada fora do intervalo: ${latitude}, ${longitude}` });
  }
  if (latitude === 0 && longitude === 0) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: 'coordenada 0, 0' });
  }
  const linha = v.Linha || {};
  const destino = v.Destino || {};
  const previsao = v.Previsao || {};
  let acessivel = null;
  if (v.Acessivel === 1 || v.Acessivel === true) acessivel = true;
  if (v.Acessivel === 0 || v.Acessivel === false) acessivel = false;
  return {
    numeroOnibus: textoOuNulo(v.Numero),
    linha: textoOuNulo(linha.LinhaNumero),
    itinerario: textoOuNulo(linha.LinhaItinerario),
    destino: textoOuNulo(destino.DestinoNome),
    latitude,
    longitude,
    situacao: textoOuNulo(v.Situacao),
    acessivel,
    horaPrevista: textoOuNulo(previsao.HoraChegadaPrevista),
    minutos: numeroOuNulo(previsao.PrevisaoChegada),
  };
}

export async function buscarPosicao(numeroPonto, numeroOnibus, opcoes = {}) {
  const json = await postarFormulario(
    URL_BASE_API + CAMINHO_POSICAO,
    { qryIdPontoParada: numeroPonto, qryIdVeiculo: numeroOnibus },
    { ...opcoes, operacao: 'posicao' },
  );
  return normalizarPosicao(json);
}

function coordenadaOuNula(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== 'string' || valor.trim() === '') return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

export function normalizarPontosProximos(json) {
  verificarEnvelope(json, 'pontos-proximos');
  if (!Array.isArray(json.data)) {
    throw criarErro('RESPOSTA_INVALIDA', { operacao: 'pontos-proximos', motivo: 'campo "data" não é uma lista' });
  }
  const pontos = [];
  for (const item of json.data) {
    if (item === null || typeof item !== 'object') continue;
    const numeroPonto = textoOuNulo(item.IdPontoParada);
    const latitude = coordenadaOuNula(item.Latitude);
    const longitude = coordenadaOuNula(item.Longitude);
    if (numeroPonto === null || latitude === null || longitude === null) continue;
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
    if (latitude === 0 && longitude === 0) continue;
    pontos.push({ numeroPonto, endereco: textoOuNulo(item.Endereco), latitude, longitude });
  }
  return pontos;
}

export async function buscarPontosProximos(latitude, longitude, opcoes = {}) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw criarErro('ERRO_INESPERADO', { operacao: 'pontos-proximos', mensagemOriginal: `coordenada inválida para a busca: ${latitude}, ${longitude}` });
  }
  const json = await postarFormulario(
    URL_BASE_API + CAMINHO_PONTOS_PROXIMOS,
    { qryLatitude: latitude.toFixed(6), qryLongitude: longitude.toFixed(6) },
    { ...opcoes, operacao: 'pontos-proximos' },
  );
  return normalizarPontosProximos(json);
}
