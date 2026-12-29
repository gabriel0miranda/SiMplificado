import { criarErro } from './erros.js';
import { TEMPO_LIMITE_LOCALIZACAO_MS } from './config.js';

const PERMISSAO_NEGADA = 1;
const POSICAO_INDISPONIVEL = 2;
const TEMPO_ESGOTADO = 3;

export function converterErroLocalizacao(erro) {
  const mensagem = erro && erro.message ? erro.message : '';
  if (erro && erro.code === PERMISSAO_NEGADA) {
    return criarErro('LOCALIZACAO_NEGADA', { mensagemNavegador: mensagem });
  }
  if (erro && erro.code === TEMPO_ESGOTADO) {
    return criarErro('LOCALIZACAO_INDISPONIVEL', {
      motivo: `o aparelho não respondeu em ${Math.round(TEMPO_LIMITE_LOCALIZACAO_MS / 1000)} segundos`,
      mensagemNavegador: mensagem,
    });
  }
  if (erro && erro.code === POSICAO_INDISPONIVEL) {
    return criarErro('LOCALIZACAO_INDISPONIVEL', { motivo: 'o aparelho não conseguiu determinar onde você está', mensagemNavegador: mensagem });
  }
  return criarErro('LOCALIZACAO_INDISPONIVEL', { motivo: mensagem || 'erro desconhecido do navegador', mensagemNavegador: mensagem });
}

export function obterLocalizacao(geolocalizacao = globalThis.navigator && globalThis.navigator.geolocation) {
  return new Promise((resolver, rejeitar) => {
    if (!geolocalizacao || typeof geolocalizacao.getCurrentPosition !== 'function') {
      rejeitar(criarErro('LOCALIZACAO_INDISPONIVEL', { motivo: 'este navegador não oferece acesso à localização' }));
      return;
    }
    geolocalizacao.getCurrentPosition(
      (posicao) => resolver({
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
        precisaoMetros: Number.isFinite(posicao.coords.accuracy) ? posicao.coords.accuracy : null,
        obtidaEm: new Date(posicao.timestamp || Date.now()),
      }),
      (erro) => rejeitar(converterErroLocalizacao(erro)),
      { enableHighAccuracy: true, timeout: TEMPO_LIMITE_LOCALIZACAO_MS, maximumAge: 60000 },
    );
  });
}
