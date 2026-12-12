# Tarefa 01 — Esqueleto do projeto

## Objetivo

Criar a estrutura mínima do projeto: o `package.json`, a página `index.html` definitiva e versões provisórias do JavaScript e do CSS. Ao final, a página abre no navegador mostrando o campo do número do ponto (ainda sem funcionar).

## Pré-requisitos

- A pasta `tests/fixtures/` já existe com respostas reais da API. Não altere esses arquivos.
- Nenhum outro arquivo de código existe ainda.

## Arquivos desta tarefa

Crie exatamente os arquivos abaixo, com o conteúdo exato de cada bloco. Crie as pastas que faltarem.

### Arquivo: `package.json` (criar)

```json
{
  "name": "simplificado",
  "version": "0.1.0",
  "private": true,
  "description": "PWA de previsão de chegada de ônibus da RMTC Goiânia",
  "type": "module",
  "scripts": {
    "test": "node --test tests/",
    "servir": "python3 -m http.server 8000 --bind 127.0.0.1"
  }
}
```

### Arquivo: `.gitignore` (criar)

```
node_modules/
.tmp-leaflet/
```

### Arquivo: `index.html` (criar)

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SiMplificado — previsão de ônibus</title>
  <meta name="description" content="Consulte a previsão de chegada dos ônibus de Goiânia pelo número do ponto.">
  <meta name="theme-color" content="#0f3d3e">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="icon" href="icones/icone.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="icones/icone-192.png">
  <link rel="stylesheet" href="vendor/leaflet/leaflet.css">
  <link rel="stylesheet" href="css/app.css">
  <script>
    window.addEventListener('error', function (evento) {
      if (window.appIniciado) return;
      var caixa = document.getElementById('falha-inicial');
      if (!caixa) return;
      caixa.hidden = false;
      caixa.querySelector('pre').textContent = String(evento.message || evento.error || 'erro sem mensagem');
    });
    setTimeout(function () {
      if (window.appIniciado) return;
      var caixa = document.getElementById('falha-inicial');
      if (caixa && caixa.hidden) {
        caixa.hidden = false;
        caixa.querySelector('pre').textContent = 'O aplicativo não terminou de iniciar em 10 segundos.';
      }
    }, 10000);
  </script>
  <script src="vendor/leaflet/leaflet.js" defer></script>
  <script type="module" src="js/app.js"></script>
</head>
<body>
  <header class="topo">
    <a href="#/" class="marca">SiMplificado</a>
  </header>

  <main>
    <noscript>
      <div class="erro"><h2>JavaScript desativado</h2><p>Este aplicativo precisa de JavaScript para consultar as previsões. Ative o JavaScript no navegador.</p></div>
    </noscript>

    <div id="falha-inicial" class="erro" hidden>
      <h2>O aplicativo não conseguiu iniciar</h2>
      <p>Uma parte do aplicativo falhou ao carregar. Recarregue a página. Se continuar, os detalhes abaixo ajudam a descobrir o problema.</p>
      <pre></pre>
    </div>

    <div id="area-erro" role="alert" hidden></div>

    <section id="tela-busca" hidden>
      <h1>Quando passa o ônibus?</h1>
      <form id="formulario-busca" novalidate>
        <label for="campo-ponto">Número do ponto de ônibus</label>
        <input id="campo-ponto" name="ponto" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="search" placeholder="Ex.: 954" aria-describedby="erro-campo-ponto dica-ponto">
        <p id="erro-campo-ponto" class="erro-campo" hidden></p>
        <p id="dica-ponto" class="dica">O número está na placa do ponto.</p>
        <button type="submit">Ver previsões</button>
      </form>
    </section>

    <section id="tela-previsoes" hidden>
      <a href="#/" class="voltar">← Consultar outro ponto</a>
      <h1 id="titulo-previsoes"></h1>
      <p id="estado-previsoes" class="estado" aria-live="polite"></p>
      <button id="botao-atualizar-previsoes" type="button">Atualizar agora</button>
      <ul id="lista-previsoes" class="lista-previsoes"></ul>
    </section>

    <section id="tela-mapa" hidden>
      <a id="link-voltar-previsoes" href="#/" class="voltar">← Voltar</a>
      <h1 id="titulo-mapa"></h1>
      <p id="estado-mapa" class="estado" aria-live="polite"></p>
      <button id="botao-atualizar-mapa" type="button">Atualizar agora</button>
      <div id="erro-mapa" hidden></div>
      <div id="mapa" role="img" aria-label="Mapa com a posição do ônibus"></div>
      <p class="dica">A API da RMTC não informa a localização do ponto, por isso o mapa mostra apenas o ônibus.</p>
      <dl id="dados-posicao" class="dados-posicao"></dl>
      <a id="link-mapa-externo" href="#" target="_blank" rel="noopener" hidden>Abrir esta posição no OpenStreetMap</a>
    </section>
  </main>

  <footer class="rodape">
    <p>Dados do serviço SiMapp da RMTC Goiânia. Este aplicativo não é oficial e mostra exatamente o que o serviço informa.</p>
    <p id="aviso-offline" hidden></p>
  </footer>
</body>
</html>
```

O `index.html` acima já é a versão final. Ele cita arquivos que só existirão em tarefas futuras (Leaflet, ícones, manifesto). Até lá, o navegador registra erros 404 para esses arquivos; isso é esperado.

### Arquivo: `js/app.js` (criar)

```js
// Provisório: este arquivo será substituído na tarefa 11.
window.appIniciado = true;
document.getElementById('tela-busca').hidden = false;
```

### Arquivo: `css/app.css` (criar)

```css
/* Provisório: este arquivo será substituído na tarefa 15. */
[hidden] { display: none !important; }
```

### Arquivo: `tests/esqueleto.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);

test('arquivos básicos existem', () => {
  const arquivos = [
    'package.json', 'index.html', 'css/app.css', 'js/app.js',
    'tests/fixtures/previsoes-ok.json', 'tests/fixtures/posicao-ok.json',
  ];
  for (const arquivo of arquivos) {
    assert.ok(existsSync(new URL(arquivo, raiz)), `arquivo ausente: ${arquivo}`);
  }
});

test('package.json usa módulos ES e o executor de testes do Node', () => {
  const pacote = JSON.parse(readFileSync(new URL('package.json', raiz), 'utf8'));
  assert.equal(pacote.type, 'module');
  assert.equal(pacote.scripts.test, 'node --test tests/');
});

test('index.html tem todos os elementos que o código procura', () => {
  const html = readFileSync(new URL('index.html', raiz), 'utf8');
  const ids = [
    'falha-inicial', 'area-erro', 'tela-busca', 'formulario-busca', 'campo-ponto', 'erro-campo-ponto',
    'tela-previsoes', 'titulo-previsoes', 'estado-previsoes', 'botao-atualizar-previsoes', 'lista-previsoes',
    'tela-mapa', 'link-voltar-previsoes', 'titulo-mapa', 'estado-mapa', 'botao-atualizar-mapa',
    'erro-mapa', 'mapa', 'dados-posicao', 'link-mapa-externo', 'aviso-offline',
  ];
  for (const id of ids) {
    assert.match(html, new RegExp(`id="${id}"`), `index.html sem o elemento id="${id}"`);
  }
});
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0` e 3 testes aprovados (`ℹ pass 3`).

## Critérios de aceite

- [ ] Os seis arquivos existem com o conteúdo exato dos blocos.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
