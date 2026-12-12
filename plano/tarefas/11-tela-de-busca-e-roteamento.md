# Tarefa 11 — Tela de busca e roteamento

## Objetivo

Fazer a primeira tela funcionar de ponta a ponta:

1. `js/ui/telaBusca.js` — valida o número digitado; se for inválido, mostra o motivo abaixo do campo; se for válido, navega para `#/ponto/<número>`.
2. `js/app.js` (versão final) — escuta mudanças de hash, esconde todas as telas e mostra a da rota atual. Também instala os tratadores globais de erro (`error` e `unhandledrejection`), para que nenhuma falha inesperada passe em silêncio, e registra o *service worker*.
3. Versões provisórias de `js/ui/telaPrevisoes.js` e `js/ui/telaMapa.js`, só para o `app.js` conseguir importá-las. Elas serão substituídas nas tarefas 12 e 14.

## Pré-requisitos

- Tarefas 01 a 10 concluídas.

## Arquivos desta tarefa

### Arquivo: `js/ui/telaBusca.js` (criar)

```js
import { validarNumeroPonto } from '../validacao.js';
import { linkPrevisoes } from '../rotas.js';

const secao = document.getElementById('tela-busca');
const formulario = document.getElementById('formulario-busca');
const campo = document.getElementById('campo-ponto');
const erroCampo = document.getElementById('erro-campo-ponto');

export function iniciarTelaBusca() {
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const resultado = validarNumeroPonto(campo.value);
    if (!resultado.ok) {
      erroCampo.textContent = resultado.motivo;
      erroCampo.hidden = false;
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
      return;
    }
    erroCampo.textContent = '';
    erroCampo.hidden = true;
    campo.removeAttribute('aria-invalid');
    location.hash = linkPrevisoes(resultado.valor);
  });
}

export function mostrarTelaBusca() {
  secao.hidden = false;
  campo.focus();
}

export function esconderTelaBusca() {
  secao.hidden = true;
}
```

### Arquivo: `js/ui/telaPrevisoes.js` (criar)

```js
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
```

### Arquivo: `js/ui/telaMapa.js` (criar)

```js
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
```

### Arquivo: `js/app.js` (substituir todo o conteúdo)

```js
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
```

O `app.js` registra `./sw.js`, que só será criado na tarefa 16. Até lá, o rodapé mostra o aviso "O modo de instalação/abertura sem internet não pôde ser ativado". Isso é esperado e demonstra a regra de não esconder erros.

## Verificação

```sh
npm test
python3 ferramentas/ver-tela.py '#/' --deve-conter 'Quando passa o ônibus?' --deve-conter 'Ver previsões'
python3 ferramentas/ver-tela.py '#/ponto/954' --deve-conter 'Ponto 954'
python3 ferramentas/ver-tela.py '#/ponto/954/onibus/50500' --deve-conter 'Ônibus 50500'
python3 ferramentas/ver-tela.py '#/xyz' --deve-conter 'Endereço não reconhecido' --deve-conter 'Detalhes técnicos'
```

Todos os comandos devem terminar sem `FALTOU:` na saída.

## Critérios de aceite

- [ ] As quatro verificações com `ver-tela.py` passam.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
