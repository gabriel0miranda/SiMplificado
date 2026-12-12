import { textoDetalhesTecnicos } from '../erros.js';

function criar(tag, texto, classe) {
  const elemento = document.createElement(tag);
  if (texto !== undefined) elemento.textContent = texto;
  if (classe) elemento.className = classe;
  return elemento;
}

export function mostrarErro(container, erro, opcoes = {}) {
  const caixa = criar('div', undefined, 'erro');
  caixa.append(criar('h2', erro.titulo));
  caixa.append(criar('p', erro.explicacao));

  const oQueFazer = criar('p');
  oQueFazer.append(criar('strong', 'O que fazer: '), document.createTextNode(erro.oQueFazer));
  caixa.append(oQueFazer);

  if (opcoes.aoTentarNovamente) {
    const botao = criar('button', 'Tentar novamente');
    botao.type = 'button';
    botao.addEventListener('click', opcoes.aoTentarNovamente);
    caixa.append(botao);
  }
  if (opcoes.linkInicio) {
    const link = criar('a', 'Voltar ao início');
    link.href = '#/';
    caixa.append(link);
  }

  const detalhes = criar('details');
  detalhes.append(criar('summary', 'Detalhes técnicos'), criar('pre', textoDetalhesTecnicos(erro)));
  caixa.append(detalhes);

  container.replaceChildren(caixa);
  container.hidden = false;
}

export function limparErro(container) {
  container.replaceChildren();
  container.hidden = true;
}
