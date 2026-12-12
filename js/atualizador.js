export function criarAtualizador(tarefa, intervaloMs) {
  let ativo = false;
  let temporizador = null;

  function agendar() {
    if (ativo && temporizador === null) {
      temporizador = setTimeout(ciclo, intervaloMs);
    }
  }

  async function ciclo() {
    temporizador = null;
    if (!ativo) return;
    try {
      if (!document.hidden) {
        await tarefa();
      }
    } finally {
      agendar();
    }
  }

  return {
    iniciar() {
      ativo = true;
      agendar();
    },
    parar() {
      ativo = false;
      if (temporizador !== null) {
        clearTimeout(temporizador);
        temporizador = null;
      }
    },
  };
}
