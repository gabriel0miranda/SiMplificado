const SO_ALGARISMOS = /^[0-9]+$/;

export function lerRota(hash) {
  const texto = String(hash ?? '');
  if (texto === '' || texto === '#' || texto === '#/') return { tela: 'busca' };
  const partes = texto.replace(/^#\/?/, '').split('/').filter((p) => p !== '');
  if (partes.length === 2 && partes[0] === 'ponto' && SO_ALGARISMOS.test(partes[1])) {
    return { tela: 'previsoes', ponto: partes[1] };
  }
  if (partes.length === 4 && partes[0] === 'ponto' && SO_ALGARISMOS.test(partes[1])
    && partes[2] === 'onibus' && SO_ALGARISMOS.test(partes[3])) {
    return { tela: 'mapa', ponto: partes[1], onibus: partes[3] };
  }
  return { tela: 'desconhecida', hash: texto };
}

export function linkBusca() {
  return '#/';
}

export function linkPrevisoes(ponto) {
  return `#/ponto/${encodeURIComponent(ponto)}`;
}

export function linkMapa(ponto, onibus) {
  return `#/ponto/${encodeURIComponent(ponto)}/onibus/${encodeURIComponent(onibus)}`;
}
