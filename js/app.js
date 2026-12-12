import { lerRota } from './rotas.js';
import { criarErro, paraErroApp } from './erros.js';
import { mostrarErro, limparErro } from './ui/painelErro.js';
import { iniciarTelaBusca, mostrarTelaBusca, esconderTelaBusca } from './ui/telaBusca.js';
import { mostrarTelaPrevisoes, esconderTelaPrevisoes } from './ui/telaPrevisoes.js';
import { mostrarTelaMapa, esconderTelaMapa } from './ui/telaMapa.js';

const areaErro = document.getElementById('area-erro');
const avisoOffline = document.getElementById('aviso-offline');

function aplicarRota() {
  const rota = lerRota(location.hash);
  esconderTelaBusca();
  esconderTelaPrevisoes();
  esconderTelaMapa();
  limparErro(areaErro);
  window.scrollTo(0, 0);
  if (rota.tela === 'busca') {
    mostrarTelaBusca();
  } else if (rota.tela === 'previsoes') {
    mostrarTelaPrevisoes(rota.ponto);
  } else if (rota.tela === 'mapa') {
    mostrarTelaMapa(rota.ponto, rota.onibus);
  } else {
    mostrarErro(areaErro, criarErro('ROTA_DESCONHECIDA', { hash: rota.hash }), { linkInicio: true });
  }
}

function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    avisoOffline.textContent = 'Este navegador não suporta service worker: o aplicativo não abrirá sem internet.';
    avisoOffline.hidden = false;
    return;
  }
  navigator.serviceWorker.register('./sw.js').catch((erro) => {
    avisoOffline.textContent = `O modo de instalação/abertura sem internet não pôde ser ativado: ${erro && erro.message ? erro.message : erro}`;
    avisoOffline.hidden = false;
  });
}

window.addEventListener('error', (evento) => {
  mostrarErro(areaErro, paraErroApp(evento.error || evento.message), { linkInicio: true });
});
window.addEventListener('unhandledrejection', (evento) => {
  mostrarErro(areaErro, paraErroApp(evento.reason), { linkInicio: true });
});
window.addEventListener('hashchange', aplicarRota);

iniciarTelaBusca();
aplicarRota();
registrarServiceWorker();
window.appIniciado = true;
