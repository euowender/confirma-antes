// Erros de domínio com código HTTP e mensagem em pt-BR simples.

export class ErroDominio extends Error {
  constructor(
    public codigo: string,
    public statusHttp: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroDominio";
  }
}

export const erros = {
  naoAutenticado: () =>
    new ErroDominio("nao_autenticado", 401, "Você precisa entrar para continuar."),
  semPermissao: () =>
    new ErroDominio("sem_permissao", 403, "Você não tem permissão para fazer isso."),
  naoEncontrado: (oQue = "Registro") =>
    new ErroDominio("nao_encontrado", 404, `${oQue} não encontrado.`),
  validacao: (mensagem: string) => new ErroDominio("validacao", 422, mensagem),
  conflito: (mensagem: string) => new ErroDominio("conflito", 409, mensagem),
  pausaAtiva: (segundosRestantes: number) =>
    new ErroDominio(
      "pausa_ativa",
      409,
      `A pausa de segurança ainda está valendo. Faltam ${segundosRestantes} segundos. Respire, leia as perguntas com calma.`,
    ),
  emailEmUso: () =>
    new ErroDominio("email_em_uso", 409, "Este e-mail já está cadastrado."),
  credenciaisInvalidas: () =>
    new ErroDominio("credenciais_invalidas", 401, "E-mail ou senha incorretos."),
};
