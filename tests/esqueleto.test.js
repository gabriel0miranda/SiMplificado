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
