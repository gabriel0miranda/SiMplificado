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
Pontos próximos (qualquer coordenada):
  resposta real gravada em volta do ponto 954 (tests/fixtures/pontos-proximos-ok.json).
  Em #/ponto/954/onibus/50500 o ponto é encontrado; em #/ponto/1/onibus/50500, não.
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

        if self.path.endswith('/pontoparada/proximos'):
            return self.responder(200, ler_fixture('pontos-proximos-ok.json'))

        return self.responder(404, b'rota desconhecida', 'text/plain')

    def log_message(self, formato, *argumentos):
        print('[servidor-falso]', formato % argumentos)


if __name__ == '__main__':
    print(f'Servidor falso em http://127.0.0.1:{PORTA}')
    http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), Manipulador).serve_forever()
