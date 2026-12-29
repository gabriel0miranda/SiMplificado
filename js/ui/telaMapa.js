import { buscarPosicao, buscarPontosProximos } from '../api.js';
import { criarErro, paraErroApp } from '../erros.js';
import { montarResumoPosicao } from '../modeloMapa.js';
import { formatarHoraLocal } from '../formatar.js';
import { linkPrevisoes } from '../rotas.js';
import { criarAtualizador } from '../atualizador.js';
import { INTERVALO_POSICAO_MS, ALCANCE_PONTOS_PROXIMOS_TEXTO } from '../config.js';
import { obterLocalizacao } from '../localizacao.js';
import {
  encontrarPonto, distanciaEmMetros, formatarDistancia, lerPontoGuardado, guardarPonto,
} from '../localPonto.js';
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
const estadoPonto = document.getElementById('estado-ponto');
const avisoPonto = document.getElementById('aviso-ponto');
const botaoLocalizarPonto = document.getElementById('botao-localizar-ponto');
const erroPonto = document.getElementById('erro-ponto');

let mapa = null;
let marcador = null;
let marcadorReferencia = null;
let avisouFalhaDoMapa = false;
let pontoAtual = null;
let onibusAtual = null;
let pedidoAtual = 0;
let buscaPontoAtual = 0;
let ultimaAtualizacao = null;
let ultimaPosicaoOnibus = null;
// referencia: null, { tipo: 'ponto', ponto, guardado, falhaAoGuardar } ou { tipo: 'usuario', localizacao }
let referencia = null;
const atualizador = criarAtualizador(carregar, INTERVALO_POSICAO_MS);

botaoAtualizar.addEventListener('click', () => carregar());
botaoLocalizarPonto.addEventListener('click', () => localizarPonto());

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

function lerArmazenamento() {
  try {
    return window.localStorage;
  } catch {
    // Alguns navegadores bloqueiam o localStorage (modo privado, cookies desativados).
    // Sem ele o ponto apenas não fica guardado; a tela explica isso ao usuário.
    return null;
  }
}

export function mostrarTelaMapa(ponto, onibus) {
  pontoAtual = ponto;
  onibusAtual = onibus;
  ultimaAtualizacao = null;
  ultimaPosicaoOnibus = null;
  avisouFalhaDoMapa = false;
  buscaPontoAtual += 1;
  limparErro(erroMapa);
  limparErro(erroPonto);
  titulo.textContent = `Ônibus ${onibus}`;
  linkVoltar.href = linkPrevisoes(ponto);
  linkVoltar.textContent = `← Voltar às previsões do ponto ${ponto}`;
  dados.replaceChildren();
  linkExterno.hidden = true;
  if (marcador !== null) {
    marcador.remove();
    marcador = null;
  }
  removerReferencia();
  secao.hidden = false;
  prepararMapa();
  const armazenamento = lerArmazenamento();
  const guardado = armazenamento ? lerPontoGuardado(armazenamento, ponto) : null;
  if (guardado) {
    definirReferencia({ tipo: 'ponto', ponto: guardado, guardado: true, falhaAoGuardar: false });
  } else {
    desenharTextoPonto();
  }
  carregar();
  atualizador.iniciar();
}

export function esconderTelaMapa() {
  secao.hidden = true;
  atualizador.parar();
  pontoAtual = null;
  onibusAtual = null;
  pedidoAtual += 1;
  buscaPontoAtual += 1;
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
    ultimaPosicaoOnibus = { latitude: posicao.latitude, longitude: posicao.longitude };
    limparErro(areaErro);
    desenharDados(montarResumoPosicao(posicao));
    desenharMarcador(posicao.latitude, posicao.longitude);
    desenharTextoPonto();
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

async function localizarPonto() {
  if (pontoAtual === null) return;
  buscaPontoAtual += 1;
  const minhaBusca = buscaPontoAtual;
  const ponto = pontoAtual;
  limparErro(erroPonto);
  avisoPonto.hidden = true;
  botaoLocalizarPonto.disabled = true;
  estadoPonto.textContent = 'Obtendo a sua localização…';
  try {
    const localizacao = await obterLocalizacao();
    if (minhaBusca !== buscaPontoAtual) return;
    estadoPonto.textContent = `Procurando o ponto ${ponto} perto de você no servidor da RMTC…`;
    const pontos = await buscarPontosProximos(localizacao.latitude, localizacao.longitude);
    if (minhaBusca !== buscaPontoAtual) return;
    const encontrado = encontrarPonto(pontos, ponto);
    if (encontrado) {
      let guardado = false;
      let falhaAoGuardar = false;
      const armazenamento = lerArmazenamento();
      if (armazenamento) {
        try {
          guardarPonto(armazenamento, encontrado);
          guardado = true;
        } catch {
          // Armazenamento cheio ou bloqueado: o ponto aparece agora, e o texto avisa
          // que ele não ficou guardado para a próxima vez.
          falhaAoGuardar = true;
        }
      } else {
        falhaAoGuardar = true;
      }
      definirReferencia({ tipo: 'ponto', ponto: encontrado, guardado, falhaAoGuardar });
    } else {
      definirReferencia({ tipo: 'usuario', localizacao });
    }
  } catch (erro) {
    if (minhaBusca !== buscaPontoAtual) return;
    mostrarErro(erroPonto, paraErroApp(erro), { aoTentarNovamente: () => localizarPonto() });
    desenharTextoPonto();
  } finally {
    if (minhaBusca === buscaPontoAtual) botaoLocalizarPonto.disabled = false;
  }
}

function desenharTextoPonto() {
  avisoPonto.hidden = true;
  avisoPonto.textContent = '';
  if (referencia === null) {
    estadoPonto.textContent = `A API da RMTC não informa onde fica o ponto. Para mostrá-lo no mapa, o aplicativo pode usar a sua localização e procurar o ponto ${pontoAtual} entre os pontos a até ${ALCANCE_PONTOS_PROXIMOS_TEXTO} de você. A localização é enviada apenas ao servidor da RMTC, para essa busca.`;
    botaoLocalizarPonto.textContent = 'Mostrar o ponto no mapa (usa sua localização)';
    botaoLocalizarPonto.hidden = false;
    return;
  }

  if (referencia.tipo === 'ponto') {
    const p = referencia.ponto;
    const partes = [`Ponto ${p.numeroPonto}: ${p.endereco || 'endereço não informado'}.`];
    if (ultimaPosicaoOnibus) {
      const metros = distanciaEmMetros(ultimaPosicaoOnibus.latitude, ultimaPosicaoOnibus.longitude, p.latitude, p.longitude);
      partes.push(`Distância em linha reta entre o ônibus e o ponto: ${formatarDistancia(metros)}.`);
    }
    if (referencia.guardado) partes.push('A posição do ponto fica guardada neste aparelho.');
    if (referencia.falhaAoGuardar) partes.push('O navegador não permitiu guardar a posição do ponto; na próxima vez será preciso buscar de novo.');
    estadoPonto.textContent = partes.join(' ');
    botaoLocalizarPonto.hidden = true;
    return;
  }

  const l = referencia.localizacao;
  const precisao = l.precisaoMetros !== null ? `, com precisão de ${formatarDistancia(l.precisaoMetros)}` : '';
  avisoPonto.textContent = `Você parece estar longe do ponto ${pontoAtual}, a mais de ${ALCANCE_PONTOS_PROXIMOS_TEXTO}: ele não apareceu entre os pontos que o servidor da RMTC listou perto de você, por isso a posição dele continua desconhecida.`;
  avisoPonto.hidden = false;
  const partes = [`O mapa mostra onde você estava às ${formatarHoraLocal(l.obtidaEm)}${precisao}.`];
  if (ultimaPosicaoOnibus) {
    const metros = distanciaEmMetros(ultimaPosicaoOnibus.latitude, ultimaPosicaoOnibus.longitude, l.latitude, l.longitude);
    partes.push(`Distância em linha reta entre o ônibus e você: ${formatarDistancia(metros)}.`);
  }
  estadoPonto.textContent = partes.join(' ');
  botaoLocalizarPonto.textContent = 'Procurar o ponto de novo';
  botaoLocalizarPonto.hidden = false;
}

function rotuloDoMapa(texto) {
  const elemento = document.createElement('span');
  elemento.textContent = texto;
  return elemento;
}

function removerReferencia() {
  referencia = null;
  if (marcadorReferencia !== null) {
    marcadorReferencia.remove();
    marcadorReferencia = null;
  }
}

function definirReferencia(nova) {
  removerReferencia();
  referencia = nova;
  desenharTextoPonto();
  if (mapa === null) return;
  const ehPonto = nova.tipo === 'ponto';
  const lugar = ehPonto ? nova.ponto : nova.localizacao;
  marcadorReferencia = window.L.circleMarker([lugar.latitude, lugar.longitude], {
    radius: 9, color: '#ffffff', weight: 3, fillColor: ehPonto ? '#0f3d3e' : '#1d4ed8', fillOpacity: 1,
  })
    .bindTooltip(rotuloDoMapa(ehPonto ? `Ponto ${nova.ponto.numeroPonto}` : 'Você'), { permanent: true, direction: 'top', offset: [0, -8] })
    .addTo(mapa);
  enquadrar();
}

function enquadrar() {
  if (mapa === null) return;
  const lugares = [];
  if (marcador !== null) lugares.push(marcador.getLatLng());
  if (marcadorReferencia !== null) lugares.push(marcadorReferencia.getLatLng());
  if (lugares.length === 1) mapa.setView(lugares[0], 16);
  if (lugares.length === 2) mapa.fitBounds(window.L.latLngBounds(lugares), { padding: [40, 40], maxZoom: 17 });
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
    })
      .bindTooltip(rotuloDoMapa('Ônibus'), { permanent: true, direction: 'top', offset: [0, -10] })
      .addTo(mapa);
    enquadrar();
  } else {
    marcador.setLatLng([latitude, longitude]);
    marcador.setStyle({ opacity: 1, fillOpacity: 1 });
    if (marcadorReferencia !== null) enquadrar();
    else mapa.panTo([latitude, longitude]);
  }
}
