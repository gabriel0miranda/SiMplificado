import { formatarMinutos, formatarHoraDoServidor } from './formatar.js';

export function linkOpenStreetMap(latitude, longitude) {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
}

export function montarResumoPosicao(posicao) {
  let acessivel = 'não informado';
  if (posicao.acessivel === true) acessivel = 'sim';
  if (posicao.acessivel === false) acessivel = 'não';
  const hora = formatarHoraDoServidor(posicao.horaPrevista);
  const tempo = formatarMinutos(posicao.minutos);
  return {
    titulo: `Ônibus ${posicao.numeroOnibus || 'sem número'} — linha ${posicao.linha || '?'}`,
    campos: [
      { rotulo: 'Destino', valor: posicao.destino || 'não informado' },
      { rotulo: 'Itinerário', valor: posicao.itinerario || 'não informado' },
      { rotulo: 'Chegada prevista no ponto', valor: hora ? `${tempo} (às ${hora})` : tempo },
      { rotulo: 'Situação informada pela RMTC', valor: posicao.situacao || 'não informada' },
      { rotulo: 'Acessível', valor: acessivel },
      { rotulo: 'Coordenadas', valor: `${posicao.latitude}, ${posicao.longitude}` },
    ],
    linkMapaExterno: linkOpenStreetMap(posicao.latitude, posicao.longitude),
  };
}
