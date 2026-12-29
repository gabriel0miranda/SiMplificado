export const CATALOGO_ERROS = {
  NUMERO_PONTO_INVALIDO: {
    titulo: 'Número do ponto inválido',
    explicacao: (d) => d.motivo || 'O número digitado não é um número de ponto válido.',
    oQueFazer: 'Confira o número na placa do ponto de ônibus e digite apenas os algarismos.',
  },
  SEM_CONEXAO: {
    titulo: 'Sem conexão com o servidor da RMTC',
    explicacao: () => 'O aplicativo não conseguiu falar com o servidor da RMTC. Pode ser falta de internet no seu aparelho ou o servidor pode estar fora do ar. Daqui não dá para saber qual dos dois.',
    oQueFazer: 'Verifique sua conexão com a internet e tente novamente.',
  },
  TEMPO_ESGOTADO: {
    titulo: 'O servidor demorou demais para responder',
    explicacao: (d) => `O servidor da RMTC não respondeu em ${Math.round((d.tempoLimiteMs || 0) / 1000)} segundos. Ele pode estar sobrecarregado ou a sua conexão pode estar lenta.`,
    oQueFazer: 'Aguarde um pouco e tente novamente.',
  },
  HTTP_ERRO: {
    titulo: 'O servidor da RMTC respondeu com erro',
    explicacao: (d) => `O servidor respondeu com o código HTTP ${d.statusHttp}, que indica falha. As informações não puderam ser obtidas.`,
    oQueFazer: 'Tente novamente em alguns minutos. Se o erro continuar, o serviço da RMTC pode estar com problemas.',
  },
  RESPOSTA_INVALIDA: {
    titulo: 'Resposta do servidor não reconhecida',
    explicacao: (d) => `O servidor respondeu, mas num formato que o aplicativo não entende (${d.motivo || 'motivo não identificado'}). Talvez a API da RMTC tenha mudado.`,
    oQueFazer: 'Tente novamente. Se o erro continuar, o aplicativo precisa ser atualizado.',
  },
  API_RECUSOU: {
    titulo: 'O servidor da RMTC não atendeu o pedido',
    explicacao: (d) => (d.mensagemServidor && String(d.mensagemServidor).trim() !== '')
      ? `O servidor da RMTC respondeu: "${String(d.mensagemServidor).trim()}"`
      : 'O servidor da RMTC recusou o pedido sem informar o motivo.',
    oQueFazer: (d) => {
      if (d.operacao === 'posicao') return 'Espere alguns instantes e tente novamente. Se continuar, o ônibus pode estar sem sinal de localização.';
      if (d.operacao === 'pontos-proximos') return 'Tente novamente em alguns instantes. O ônibus continua sendo acompanhado normalmente.';
      return 'Confira o número do ponto na placa e tente novamente.';
    },
  },
  POSICAO_INVALIDA: {
    titulo: 'Posição do ônibus inválida',
    explicacao: (d) => `O servidor respondeu, mas a posição recebida não é uma coordenada válida (${d.motivo || 'motivo não identificado'}).`,
    oQueFazer: 'Tente atualizar a posição em alguns instantes.',
  },
  ROTA_DESCONHECIDA: {
    titulo: 'Endereço não reconhecido',
    explicacao: (d) => `O endereço "${d.hash || ''}" não corresponde a nenhuma tela do aplicativo.`,
    oQueFazer: 'Volte para a tela inicial e digite o número do ponto.',
  },
  MAPA_INDISPONIVEL: {
    titulo: 'O mapa não pôde ser exibido',
    explicacao: (d) => `O desenho do mapa não carregou (${d.motivo || 'motivo não identificado'}). A posição do ônibus continua válida e está escrita abaixo em latitude e longitude.`,
    oQueFazer: 'Verifique sua internet. Você também pode abrir as coordenadas no link do OpenStreetMap.',
  },
  LOCALIZACAO_NEGADA: {
    titulo: 'Sem permissão para usar sua localização',
    explicacao: () => 'O navegador não liberou a sua localização para o aplicativo. Sem ela não dá para procurar o ponto no mapa. O ônibus continua sendo acompanhado normalmente.',
    oQueFazer: 'Se quiser ver o ponto no mapa, permita a localização para este site nas configurações do navegador e toque de novo no botão.',
  },
  LOCALIZACAO_INDISPONIVEL: {
    titulo: 'Sua localização não pôde ser obtida',
    explicacao: (d) => `O aparelho não informou a sua posição (${d.motivo || 'motivo não identificado'}). O ônibus continua sendo acompanhado normalmente.`,
    oQueFazer: 'Verifique se a localização (GPS) do aparelho está ligada e tente novamente.',
  },
  ERRO_INESPERADO: {
    titulo: 'Erro inesperado no aplicativo',
    explicacao: (d) => `Aconteceu um erro que o aplicativo não previu: ${d.mensagemOriginal || 'sem mensagem'}.`,
    oQueFazer: 'Recarregue a página. Se o erro continuar, avise quem mantém o aplicativo, copiando os detalhes técnicos abaixo.',
  },
};

export class ErroApp extends Error {
  constructor(codigo, titulo, explicacao, oQueFazer, detalhes) {
    super(`${codigo}: ${explicacao}`);
    this.name = 'ErroApp';
    this.codigo = codigo;
    this.titulo = titulo;
    this.explicacao = explicacao;
    this.oQueFazer = oQueFazer;
    this.detalhes = detalhes;
    this.ocorridoEm = new Date();
  }
}

export function criarErro(codigo, detalhes = {}) {
  const entrada = CATALOGO_ERROS[codigo];
  if (!entrada) {
    return criarErro('ERRO_INESPERADO', { ...detalhes, mensagemOriginal: `código de erro desconhecido: ${codigo}` });
  }
  const oQueFazer = typeof entrada.oQueFazer === 'function' ? entrada.oQueFazer(detalhes) : entrada.oQueFazer;
  return new ErroApp(codigo, entrada.titulo, entrada.explicacao(detalhes), oQueFazer, detalhes);
}

export function paraErroApp(erro) {
  if (erro instanceof ErroApp) return erro;
  const mensagem = erro && erro.message ? erro.message : String(erro);
  return criarErro('ERRO_INESPERADO', { mensagemOriginal: mensagem });
}

export function textoDetalhesTecnicos(erro) {
  const linhas = [`Código: ${erro.codigo}`, `Momento: ${erro.ocorridoEm.toISOString()}`];
  for (const [chave, valor] of Object.entries(erro.detalhes || {})) {
    linhas.push(`${chave}: ${typeof valor === 'string' ? valor : JSON.stringify(valor)}`);
  }
  return linhas.join('\n');
}
