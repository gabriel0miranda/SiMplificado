// Provisório: este arquivo será substituído na tarefa 14.
const secao = document.getElementById('tela-mapa');

export function mostrarTelaMapa(ponto, onibus) {
  document.getElementById('titulo-mapa').textContent = `Ônibus ${onibus}`;
  document.getElementById('estado-mapa').textContent = 'Tela do mapa ainda em construção.';
  secao.hidden = false;
}

export function esconderTelaMapa() {
  secao.hidden = true;
}
