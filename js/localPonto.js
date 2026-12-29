const PREFIXO_CHAVE = 'simplificado:ponto:';
const RAIO_TERRA_M = 6371000;

export function encontrarPonto(pontos, numeroPonto) {
  const procurado = String(numeroPonto);
  return pontos.find((ponto) => ponto.numeroPonto === procurado) || null;
}

export function distanciaEmMetros(latitude1, longitude1, latitude2, longitude2) {
  const rad = (graus) => (graus * Math.PI) / 180;
  const dLat = rad(latitude2 - latitude1);
  const dLon = rad(longitude2 - longitude1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(latitude1)) * Math.cos(rad(latitude2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAIO_TERRA_M * Math.asin(Math.sqrt(a));
}

export function formatarDistancia(metros) {
  if (!Number.isFinite(metros) || metros < 0) return 'distância desconhecida';
  if (metros < 1000) return `${Math.round(metros / 10) * 10} m`;
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
}

function pontoValido(ponto, numeroPonto) {
  return ponto !== null && typeof ponto === 'object'
    && ponto.numeroPonto === String(numeroPonto)
    && Number.isFinite(ponto.latitude) && Number.isFinite(ponto.longitude);
}

// Devolve o ponto guardado neste aparelho ou null. Um registro corrompido é
// apagado e tratado como "ainda não guardado": a tela então oferece a busca.
export function lerPontoGuardado(armazenamento, numeroPonto) {
  const chave = PREFIXO_CHAVE + numeroPonto;
  const texto = armazenamento.getItem(chave);
  if (texto === null) return null;
  let ponto;
  try {
    ponto = JSON.parse(texto);
  } catch {
    armazenamento.removeItem(chave);
    return null;
  }
  if (!pontoValido(ponto, numeroPonto)) {
    armazenamento.removeItem(chave);
    return null;
  }
  return {
    numeroPonto: ponto.numeroPonto,
    endereco: typeof ponto.endereco === 'string' ? ponto.endereco : null,
    latitude: ponto.latitude,
    longitude: ponto.longitude,
  };
}

export function guardarPonto(armazenamento, ponto) {
  const registro = {
    numeroPonto: ponto.numeroPonto,
    endereco: ponto.endereco,
    latitude: ponto.latitude,
    longitude: ponto.longitude,
  };
  armazenamento.setItem(PREFIXO_CHAVE + ponto.numeroPonto, JSON.stringify(registro));
}
