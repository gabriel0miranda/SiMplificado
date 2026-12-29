const URL_API_OFICIAL = 'https://simapp.rmtcgoiania.com.br';

function escolherUrlBaseApi() {
  if (typeof location === 'undefined') return URL_API_OFICIAL;
  const ehLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const pedida = new URLSearchParams(location.search).get('api');
  return ehLocal && pedida ? pedida : URL_API_OFICIAL;
}

export const URL_BASE_API = escolherUrlBaseApi();
export const CAMINHO_PREVISOES = '/pontoparada/previsaochegada';
export const CAMINHO_POSICAO = '/veiculo/recuperarposicao';
export const CAMINHO_PONTOS_PROXIMOS = '/pontoparada/proximos';
export const TEMPO_LIMITE_MS = 15000;
export const INTERVALO_PREVISOES_MS = 30000;
export const INTERVALO_POSICAO_MS = 15000;
export const TEMPO_LIMITE_LOCALIZACAO_MS = 20000;
export const ALCANCE_PONTOS_PROXIMOS_TEXTO = 'cerca de 1,6 km';
