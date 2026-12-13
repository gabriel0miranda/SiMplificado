import { buscarPosicao } from '../api.js';
import { criarErro, paraErroApp } from '../erros.js';
import { montarResumoPosicao } from '../modeloMapa.js';
import { formatarHoraLocal } from '../formatar.js';
import { linkPrevisoes } from '../rotas.js';
import { criarAtualizador } from '../atualizador.js';
import { INTERVALO_POSICAO_MS } from '../config.js';
import { mostrarErro, limparErro } from './painelErro.js';

const secao = document.getElementById('tela-mapa');
const titulo = document.getElementById('titulo-mapa');
const linkVoltar = document.getElementById('link-voltar-previsoes');
const divMapa = document.getElementById('mapa');
const erroMapa = document.getElementById('erro-mapa');
const dados = document.getElementById('dados-posicao');
const linkExterno = document.getElementById('link-mapa-externo');
const estado = document.getElementById('estado-mapa');
const botaoAtualizar = document.getElementById('botao-atualizar-mapa');
const areaErro = document.getElementById('area-erro');

let mapa = null;
let marcador = null;
let avisouFalhaDoMapa = false;
let pontoAtual = null;
let onibusAtual = null;
let pedidoAtual = 0;
let ultimaAtualizacao = null;
const atualizador = criarAtualizador(carregar, INTERVALO_POSICAO_MS);

botaoAtualizar.addEventListener('click', () => carregar());

function avisarFalhaDoMapa(motivo) {
  if (avisouFalhaDoMapa) return;
  avisouFalhaDoMapa = true;
  mostrarErro(erroMapa, criarErro('MAPA_INDISPONIVEL', { motivo }));
}

function prepararMapa() {
  if (mapa !== null) {
    mapa.invalidateSize();
    return;
  }
  if (typeof window.L === 'undefined') {
    divMapa.hidden = true;
    avisarFalhaDoMapa('a biblioteca de mapas (Leaflet) não foi carregada');
    return;
  }
  mapa = window.L.map(divMapa);
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  })
    .on('tileerror', () => avisarFalhaDoMapa('as imagens do mapa do OpenStreetMap não puderam ser baixadas'))
    .addTo(mapa);
  mapa.setView([-16.6869, -49.2648], 12);
}

export function mostrarTelaMapa(ponto, onibus) {
  pontoAtual = ponto;
  onibusAtual = onibus;
  ultimaAtualizacao = null;
  avisouFalhaDoMapa = false;
  limparErro(erroMapa);
  titulo.textContent = `Ônibus ${onibus}`;
  linkVoltar.href = linkPrevisoes(ponto);
  linkVoltar.textContent = `← Voltar às previsões do ponto ${ponto}`;
  dados.replaceChildren();
  linkExterno.hidden = true;
  if (marcador !== null) {
    marcador.remove();
    marcador = null;
  }
  secao.hidden = false;
  prepararMapa();
  carregar();
  atualizador.iniciar();
}

export function esconderTelaMapa() {
  secao.hidden = true;
  atualizador.parar();
  pontoAtual = null;
  onibusAtual = null;
  pedidoAtual += 1;
}

async function carregar() {
  if (pontoAtual === null || onibusAtual === null) return;
  pedidoAtual += 1;
  const meuPedido = pedidoAtual;
  botaoAtualizar.disabled = true;
  estado.textContent = ultimaAtualizacao
    ? `Atualizando… (a posição mostrada é de ${formatarHoraLocal(ultimaAtualizacao)})`
    : 'Consultando a posição do ônibus no servidor da RMTC…';
  try {
    const posicao = await buscarPosicao(pontoAtual, onibusAtual);
    if (meuPedido !== pedidoAtual) return;
    ultimaAtualizacao = new Date();
    limparErro(areaErro);
    desenharDados(montarResumoPosicao(posicao));
    desenharMarcador(posicao.latitude, posicao.longitude);
    estado.textContent = `Posição recebida às ${formatarHoraLocal(ultimaAtualizacao)}. Ela se atualiza sozinha a cada ${INTERVALO_POSICAO_MS / 1000} segundos.`;
  } catch (erro) {
    if (meuPedido !== pedidoAtual) return;
    mostrarErro(areaErro, paraErroApp(erro), { aoTentarNovamente: () => carregar() });
    if (ultimaAtualizacao) {
      if (marcador !== null) marcador.setStyle({ opacity: 0.4, fillOpacity: 0.2 });
      estado.textContent = `Não foi possível atualizar. A posição mostrada é de ${formatarHoraLocal(ultimaAtualizacao)} e pode estar desatualizada.`;
    } else {
      estado.textContent = 'A posição deste ônibus não pôde ser obtida. O motivo está explicado acima.';
    }
  } finally {
    if (meuPedido === pedidoAtual) botaoAtualizar.disabled = false;
  }
}

function desenharDados(resumo) {
  titulo.textContent = resumo.titulo;
  const itens = [];
  for (const campo of resumo.campos) {
    const dt = document.createElement('dt');
    dt.textContent = campo.rotulo;
    const dd = document.createElement('dd');
    dd.textContent = campo.valor;
    itens.push(dt, dd);
  }
  dados.replaceChildren(...itens);
  linkExterno.href = resumo.linkMapaExterno;
  linkExterno.hidden = false;
}

function desenharMarcador(latitude, longitude) {
  if (mapa === null) return;
  if (marcador === null) {
    marcador = window.L.circleMarker([latitude, longitude], {
      radius: 11, color: '#ffffff', weight: 3, fillColor: '#c2410c', fillOpacity: 1,
    }).addTo(mapa);
    mapa.setView([latitude, longitude], 16);
  } else {
    marcador.setLatLng([latitude, longitude]);
    marcador.setStyle({ opacity: 1, fillOpacity: 1 });
    mapa.panTo([latitude, longitude]);
  }
}
