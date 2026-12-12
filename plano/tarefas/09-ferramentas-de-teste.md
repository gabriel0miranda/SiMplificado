# Tarefa 09 — Ferramentas de teste da interface

## Objetivo

Criar duas ferramentas em Python (sem bibliotecas externas) usadas para verificar as tarefas de interface:

1. `ferramentas/servidor-falso.py` — imita a API do SiMapp na porta 8124, respondendo com as *fixtures* de `tests/fixtures/`. Cada número de ponto escolhe um cenário (sucesso, lista vazia, ponto inexistente, HTTP 500...). Ele existe porque a API real devolve lista vazia de madrugada e não permite provocar erros.
2. `ferramentas/ver-tela.py` — abre uma rota do aplicativo no Chromium sem interface (*headless*), imprime o texto visível e, com `--deve-conter`, falha se um texto esperado não aparecer.

## Pré-requisitos

- Tarefa 02 concluída (o `config.js` aceita `?api=` em `localhost`).
- Chromium instalado (`/usr/bin/chromium`).

## Arquivos desta tarefa

### Arquivo: `ferramentas/servidor-falso.py` (criar)

```python
"""Servidor falso da API SiMapp, para testar o aplicativo sem depender do horário dos ônibus.

Uso:  python3 ferramentas/servidor-falso.py
Depois abra: http://127.0.0.1:8000/?api=http://127.0.0.1:8124#/ponto/1

Cenários, escolhidos pelo número do ponto:
  1      previsões reais gravadas (tests/fixtures/previsoes-ok.json)
  2      lista vazia
  3      ponto inexistente (status "erro")
  4      HTTP 500
  5      resposta que não é JSON
  6      demora 20 segundos (o aplicativo deve mostrar TEMPO_ESGOTADO)
  outro  igual ao 1
Posição do ônibus (qualquer ponto):
  50500  posição real gravada (tests/fixtures/posicao-ok.json)
  7      posição com coordenada 0, 0 (POSICAO_INVALIDA)
  outro  "Não foi possível obter a posição" (status "false")
"""
import http.server
import json
import os
import time
import urllib.parse

PASTA_FIXTURES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tests', 'fixtures')
PORTA = 8124


def ler_fixture(nome):
    with open(os.path.join(PASTA_FIXTURES, nome), 'rb') as arquivo:
        return arquivo.read()


class Manipulador(http.server.BaseHTTPRequestHandler):
    def responder(self, status, corpo, tipo='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', tipo)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(corpo)

    def do_POST(self):
        tamanho = int(self.headers.get('Content-Length', 0))
        campos = urllib.parse.parse_qs(self.rfile.read(tamanho).decode('utf-8'))
        ponto = campos.get('qryIdPontoParada', [''])[0]
        veiculo = campos.get('qryIdVeiculo', [''])[0]

        if self.path.endswith('/pontoparada/previsaochegada'):
            if ponto == '2':
                return self.responder(200, ler_fixture('previsoes-vazia.json'))
            if ponto == '3':
                return self.responder(200, ler_fixture('previsoes-ponto-inexistente.json'))
            if ponto == '4':
                return self.responder(500, b'Internal Server Error', 'text/plain')
            if ponto == '5':
                return self.responder(200, b'<html>manutencao</html>', 'text/html')
            if ponto == '6':
                time.sleep(20)
            return self.responder(200, ler_fixture('previsoes-ok.json'))

        if self.path.endswith('/veiculo/recuperarposicao'):
            if veiculo == '50500':
                return self.responder(200, ler_fixture('posicao-ok.json'))
            if veiculo == '7':
                dados = json.loads(ler_fixture('posicao-ok.json'))
                dados['data'][0]['Posicao'] = {'Latitude': 0, 'Longitude': 0}
                return self.responder(200, json.dumps(dados).encode('utf-8'))
            return self.responder(200, ler_fixture('posicao-indisponivel.json'))

        return self.responder(404, b'rota desconhecida', 'text/plain')

    def log_message(self, formato, *argumentos):
        print('[servidor-falso]', formato % argumentos)


if __name__ == '__main__':
    print(f'Servidor falso em http://127.0.0.1:{PORTA}')
    http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), Manipulador).serve_forever()
```

### Arquivo: `ferramentas/ver-tela.py` (criar)

```python
"""Abre uma tela do aplicativo no Chromium sem interface e imprime o texto visível.

Uso:
  python3 ferramentas/ver-tela.py '#/ponto/1'
  python3 ferramentas/ver-tela.py '#/ponto/1' --deve-conter 'Ponto 1' --deve-conter '022'
  python3 ferramentas/ver-tela.py '#/ponto/954' --api-real

Sem --api-real, o aplicativo usa o servidor falso (ferramentas/servidor-falso.py).
Com --deve-conter, o script termina com código 1 se algum texto não aparecer.
"""
import argparse
import html.parser
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PORTA_APP = 8000
PORTA_API_FALSA = 8124
ELEMENTOS_VAZIOS = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
IGNORADOS = {'script', 'style', 'noscript', 'head'}


class ExtratorDeTextoVisivel(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.pilha = []
        self.partes = []

    def handle_starttag(self, tag, atributos):
        if tag in ELEMENTOS_VAZIOS:
            return
        oculto = any(nome == 'hidden' for nome, _ in atributos) or tag in IGNORADOS
        self.pilha.append(oculto)

    def handle_endtag(self, tag):
        if tag in ELEMENTOS_VAZIOS:
            return
        if self.pilha:
            self.pilha.pop()

    def handle_data(self, dados):
        if not any(self.pilha):
            self.partes.append(dados)

    def texto(self):
        return ' '.join(' '.join(self.partes).split())


def porta_ocupada(porta):
    with socket.socket() as s:
        return s.connect_ex(('127.0.0.1', porta)) == 0


def iniciar(comando, porta):
    if porta_ocupada(porta):
        return None
    processo = subprocess.Popen(comando, cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        if porta_ocupada(porta):
            return processo
        time.sleep(0.1)
    processo.kill()
    sys.exit(f'Não foi possível iniciar: {" ".join(comando)}')


def main():
    argumentos = argparse.ArgumentParser()
    argumentos.add_argument('rota', help="parte depois do #, por exemplo '#/ponto/1'")
    argumentos.add_argument('--api-real', action='store_true')
    argumentos.add_argument('--deve-conter', action='append', default=[])
    argumentos.add_argument('--espera-ms', type=int, default=6000)
    opcoes = argumentos.parse_args()

    navegador = os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
    if not navegador:
        sys.exit('Chromium não encontrado. Defina a variável CHROMIUM com o caminho do navegador.')

    processos = [iniciar([sys.executable, '-m', 'http.server', str(PORTA_APP), '--bind', '127.0.0.1'], PORTA_APP)]
    if not opcoes.api_real:
        processos.append(iniciar([sys.executable, 'ferramentas/servidor-falso.py'], PORTA_API_FALSA))

    perfil = tempfile.mkdtemp(prefix='ver-tela-')
    consulta = '' if opcoes.api_real else f'?api=http://127.0.0.1:{PORTA_API_FALSA}'
    url = f'http://127.0.0.1:{PORTA_APP}/{consulta}{opcoes.rota}'
    try:
        resultado = subprocess.run(
            [navegador, '--headless=new', '--no-sandbox', '--disable-gpu', f'--user-data-dir={perfil}',
             f'--virtual-time-budget={opcoes.espera_ms}', '--dump-dom', url],
            capture_output=True, text=True, timeout=90,
        )
    finally:
        for processo in processos:
            if processo is not None:
                processo.kill()
        shutil.rmtree(perfil, ignore_errors=True)

    extrator = ExtratorDeTextoVisivel()
    extrator.feed(resultado.stdout)
    texto = extrator.texto()
    print(f'URL: {url}')
    print(texto)

    faltando = [esperado for esperado in opcoes.deve_conter if esperado not in texto]
    for esperado in faltando:
        print(f'FALTOU: {esperado!r}', file=sys.stderr)
    sys.exit(1 if faltando else 0)


if __name__ == '__main__':
    main()
```

## Verificação

```sh
python3 -m py_compile ferramentas/servidor-falso.py ferramentas/ver-tela.py
python3 ferramentas/ver-tela.py '#/' --deve-conter 'SiMplificado'
```

Resultado esperado: o primeiro comando não imprime nada; o segundo imprime a URL e o texto da página, terminando com código 0. Ainda não há telas funcionando; só é preciso que o script rode.

## Critérios de aceite

- [ ] Os dois scripts compilam sem erro.
- [ ] `ver-tela.py` imprime o texto da página.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
