// Provisório: este arquivo será substituído na tarefa 12.
const secao = document.getElementById('tela-previsoes');

export function mostrarTelaPrevisoes(ponto) {
  document.getElementById('titulo-previsoes').textContent = `Ponto ${ponto}`;
  document.getElementById('estado-previsoes').textContent = 'Tela de previsões ainda em construção.';
  secao.hidden = false;
}

export function esconderTelaPrevisoes() {
  secao.hidden = true;
}
