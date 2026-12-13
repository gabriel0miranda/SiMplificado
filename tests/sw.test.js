import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const textoSw = readFileSync(new URL('sw.js', raiz), 'utf8');
const blocoArquivos = /const ARQUIVOS = \[([\s\S]*?)\];/.exec(textoSw);
const arquivos = blocoArquivos ? [...blocoArquivos[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];

test('sw.js declara VERSAO e ARQUIVOS', () => {
  assert.match(textoSw, /const VERSAO = 'simplificado-v\d+';/);
  assert.ok(arquivos.length > 0, 'lista ARQUIVOS não encontrada');
});

test('todo arquivo listado no service worker existe', () => {
  for (const caminho of arquivos) {
    if (caminho === './') continue;
    assert.ok(existsSync(new URL(caminho, raiz)), `listado no sw.js mas não existe: ${caminho}`);
  }
});

test('todo módulo JavaScript do aplicativo está listado no service worker', () => {
  const modulos = [
    ...readdirSync(new URL('js/', raiz)).filter((n) => n.endsWith('.js')).map((n) => `./js/${n}`),
    ...readdirSync(new URL('js/ui/', raiz)).filter((n) => n.endsWith('.js')).map((n) => `./js/ui/${n}`),
  ];
  for (const modulo of modulos) {
    assert.ok(arquivos.includes(modulo), `falta no ARQUIVOS do sw.js: ${modulo}`);
  }
});

test('o service worker nunca guarda respostas da API em cache', () => {
  assert.doesNotMatch(textoSw, /simapp/);
  assert.match(textoSw, /url\.origin !== self\.location\.origin/);
});
