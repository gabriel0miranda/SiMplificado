import { formatarMinutos, formatarHoraDoServidor, descreverQualidade } from './formatar.js';

function motivoSemLocalizacao(chegada) {
  if (chegada.numeroOnibus !== null) return null;
  if (chegada.qualidade === 'tabela-horaria') {
    return 'Previsão pela tabela horária: o servidor não indicou qual ônibus fará esta viagem, então não há o que localizar.';
  }
  return 'O servidor não informou o número do ônibus desta viagem, então não é possível localizá-lo.';
}

function montarChegada(rotulo, chegada) {
  return {
    rotulo,
    tempoTexto: formatarMinutos(chegada.minutos),
    horaTexto: formatarHoraDoServidor(chegada.horaPrevista),
    qualidade: chegada.qualidade,
    qualidadeTexto: descreverQualidade(chegada.qualidade, chegada.qualidadeTexto),
    numeroOnibus: chegada.numeroOnibus,
    podeLocalizar: chegada.numeroOnibus !== null,
    motivoSemLocalizacao: motivoSemLocalizacao(chegada),
  };
}

function minutosParaOrdenar(previsao) {
  const m = previsao.proximo ? previsao.proximo.minutos : null;
  return m === null ? Number.POSITIVE_INFINITY : m;
}

export function montarItensDaLista(previsoes) {
  const ordenadas = [...previsoes].sort((a, b) => {
    const diferenca = minutosParaOrdenar(a) - minutosParaOrdenar(b);
    if (diferenca !== 0 && !Number.isNaN(diferenca)) return diferenca;
    return a.linha.localeCompare(b.linha);
  });
  return ordenadas.map((p, indice) => {
    const chegadas = [];
    if (p.proximo) chegadas.push(montarChegada('Próximo', p.proximo));
    if (p.seguinte) chegadas.push(montarChegada('Seguinte', p.seguinte));
    return {
      chave: `${p.linha}-${indice}`,
      linha: p.linha,
      destino: p.destino,
      chegadas,
      semChegadas: chegadas.length === 0,
    };
  });
}
