export const MAXIMO_ALGARISMOS = 10;

export function validarNumeroPonto(texto) {
  const limpo = String(texto ?? '').trim();
  if (limpo === '') {
    return { ok: false, motivo: 'Digite o número do ponto de ônibus.' };
  }
  if (!/^[0-9]+$/.test(limpo)) {
    return { ok: false, motivo: 'O número do ponto deve ter apenas algarismos (0 a 9), sem letras, espaços ou símbolos.' };
  }
  if (limpo.length > MAXIMO_ALGARISMOS) {
    return { ok: false, motivo: `O número do ponto tem mais de ${MAXIMO_ALGARISMOS} algarismos. Confira se digitou certo.` };
  }
  return { ok: true, valor: limpo };
}
