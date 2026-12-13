import { buscarPrevisoes } from '../api.js';
import { paraErroApp } from '../erros.js';
import { montarItensDaLista } from '../modeloPrevisoes.js';
import { formatarHoraLocal } from '../formatar.js';
import { linkMapa } from '../rotas.js';
import { criarAtualizador } from '../atualizador.js';
import { INTERVALO_PREVISOES_MS } from '../config.js';
import { mostrarErro, limparErro } from './painelErro.js';

const secao = document.getElementById('tela-previsoes');
const titulo = document.getElementById('titulo-previsoes');
const estado = document.getElementById('estado-previsoes');
const lista = document.getElementById('lista-previsoes');
const botaoAtualizar = document.getElementById('botao-atualizar-previsoes');
const areaErro = document.getElementById('area-erro');

let pontoAtual = null;
let pedidoAtual = 0;
let ultimaAtualizacao = null;
const atualizador = criarAtualizador(carregar, INTERVALO_PREVISOES_MS);

botaoAtualizar.addEventListener('click', () => carregar());

export function mostrarTelaPrevisoes(ponto) {
  pontoAtual = ponto;
  ultimaAtualizacao = null;
  titulo.textContent = `Ponto ${ponto}`;
  lista.replaceChildren();
  secao.classList.remove('desatualizado');
  secao.hidden = false;
  carregar();
  atualizador.iniciar();
}

export function esconderTelaPrevisoes() {
  secao.hidden = true;
  atualizador.parar();
  pontoAtual = null;
  pedidoAtual += 1;
}

async function carregar() {
  if (pontoAtual === null) return;
  pedidoAtual += 1;
  const meuPedido = pedidoAtual;
  const ponto = pontoAtual;
  botaoAtualizar.disabled = true;
  estado.textContent = ultimaAtualizacao
    ? `Atualizando… (a lista abaixo é de ${formatarHoraLocal(ultimaAtualizacao)})`
    : 'Consultando o servidor da RMTC…';
  try {
    const previsoes = await buscarPrevisoes(ponto);
    if (meuPedido !== pedidoAtual) return;
    ultimaAtualizacao = new Date();
    limparErro(areaErro);
    secao.classList.remove('desatualizado');
    desenharLista(ponto, montarItensDaLista(previsoes));
    estado.textContent = `Atualizado às ${formatarHoraLocal(ultimaAtualizacao)}. A lista se atualiza sozinha a cada ${INTERVALO_PREVISOES_MS / 1000} segundos.`;
  } catch (erro) {
    if (meuPedido !== pedidoAtual) return;
    mostrarErro(areaErro, paraErroApp(erro), { aoTentarNovamente: () => carregar() });
    if (ultimaAtualizacao) {
      secao.classList.add('desatualizado');
      estado.textContent = `Não foi possível atualizar. A lista abaixo é de ${formatarHoraLocal(ultimaAtualizacao)} e pode estar desatualizada.`;
    } else {
      lista.replaceChildren();
      estado.textContent = 'Nenhuma previsão pôde ser obtida. O motivo está explicado acima.';
    }
  } finally {
    if (meuPedido === pedidoAtual) botaoAtualizar.disabled = false;
  }
}

function criar(tag, texto, classe) {
  const elemento = document.createElement(tag);
  if (texto !== undefined) elemento.textContent = texto;
  if (classe) elemento.className = classe;
  return elemento;
}

function desenharLista(ponto, itens) {
  if (itens.length === 0) {
    lista.replaceChildren(criar('li',
      'O servidor da RMTC respondeu, mas não informou nenhuma previsão de chegada para este ponto agora. '
      + 'O aplicativo não sabe o motivo: pode ser fora do horário de operação, ou nenhuma linha passa por aqui nos próximos minutos.',
      'vazio'));
    return;
  }
  lista.replaceChildren(...itens.map((item) => desenharItem(ponto, item)));
}

function desenharItem(ponto, item) {
  const li = criar('li', undefined, 'linha');
  const cabecalho = criar('div', undefined, 'cabecalho-linha');
  cabecalho.append(criar('span', item.linha, 'numero-linha'), criar('span', item.destino, 'destino'));
  li.append(cabecalho);

  if (item.semChegadas) {
    li.append(criar('p', 'O servidor listou esta linha, mas sem nenhuma previsão de chegada.', 'aviso'));
    return li;
  }

  const chegadas = criar('ul', undefined, 'chegadas');
  for (const chegada of item.chegadas) {
    const c = criar('li', undefined, `chegada qualidade-${chegada.qualidade}`);
    const tempo = criar('p', undefined, 'tempo');
    tempo.append(
      criar('span', `${chegada.rotulo}: `, 'rotulo'),
      criar('strong', chegada.tempoTexto),
      criar('span', chegada.horaTexto ? ` (às ${chegada.horaTexto})` : ' (horário não informado)'),
    );
    c.append(tempo, criar('p', chegada.qualidadeTexto, 'qualidade'));
    if (chegada.podeLocalizar) {
      const link = criar('a', `Ver ônibus ${chegada.numeroOnibus} no mapa`, 'botao');
      link.href = linkMapa(ponto, chegada.numeroOnibus);
      c.append(link);
    } else {
      c.append(criar('p', chegada.motivoSemLocalizacao, 'aviso'));
    }
    chegadas.append(c);
  }
  li.append(chegadas);
  return li;
}
