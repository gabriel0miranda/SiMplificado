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
