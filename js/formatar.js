export function formatarMinutos(minutos) {
  if (typeof minutos !== 'number' || !Number.isFinite(minutos) || minutos < 0) return 'sem previsão';
  const m = Math.round(minutos);
  if (m === 0) return 'chegando';
  if (m < 60) return `${m} min`;
  const horas = Math.floor(m / 60);
  const resto = m % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

export function formatarHoraDoServidor(textoIso) {
  if (typeof textoIso !== 'string') return null;
  const achado = /T(\d{2}):(\d{2})/.exec(textoIso);
  return achado ? `${achado[1]}:${achado[2]}` : null;
}

export function formatarHoraLocal(data) {
  if (!(data instanceof Date) || Number.isNaN(data.getTime())) return '??:??:??';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(data.getHours())}:${p(data.getMinutes())}:${p(data.getSeconds())}`;
}

export function descreverQualidade(qualidade, qualidadeTexto) {
  if (qualidade === 'tempo-real') return 'Tempo real: estimativa calculada a partir da posição atual do ônibus.';
  if (qualidade === 'tabela-horaria') return 'Tabela horária: estimativa pelo horário programado, sem localização do ônibus.';
  const texto = qualidadeTexto && String(qualidadeTexto).trim() !== '' ? `"${qualidadeTexto}"` : 'nenhum';
  return `Tipo de previsão não reconhecido (o servidor informou: ${texto}).`;
}
