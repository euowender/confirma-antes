import { obterBanco } from "./db";
import type {
  Confirmacao,
  ContatoConfianca,
  Familia,
  NivelRisco,
  Notificacao,
  Papel,
  RegistroAuditoria,
  RegrasFamilia,
  Sinal,
  StatusTentativa,
  TentativaPix,
  Usuario,
} from "@/lib/dominio/tipos";

// Repositórios SQLite. Toda leitura de dados de família é filtrada por
// familia_id — o isolamento entre famílias nasce aqui e é testado.

function agora(): string {
  return new Date().toISOString();
}

// ---------- Famílias e usuários ----------

export function criarFamilia(nome: string): Familia {
  const info = obterBanco()
    .prepare("INSERT INTO familias (nome, criada_em) VALUES (?, ?)")
    .run(nome, agora());
  const familia = buscarFamilia(Number(info.lastInsertRowid))!;
  obterBanco()
    .prepare("INSERT INTO regras_familia (familia_id) VALUES (?)")
    .run(familia.id);
  return familia;
}

export function buscarFamilia(id: number): Familia | null {
  const linha = obterBanco().prepare("SELECT * FROM familias WHERE id = ?").get(id) as
    | { id: number; nome: string; criada_em: string }
    | undefined;
  return linha ? { id: linha.id, nome: linha.nome, criadaEm: linha.criada_em } : null;
}

interface LinhaUsuario {
  id: number;
  familia_id: number;
  nome: string;
  email: string;
  senha_hash: string;
  papel: Papel;
  criado_em: string;
}

function mapearUsuario(linha: LinhaUsuario): Usuario {
  return {
    id: linha.id,
    familiaId: linha.familia_id,
    nome: linha.nome,
    email: linha.email,
    papel: linha.papel,
    criadoEm: linha.criado_em,
  };
}

export function criarUsuario(dados: {
  familiaId: number;
  nome: string;
  email: string;
  senhaHash: string;
  papel: Papel;
}): Usuario {
  const info = obterBanco()
    .prepare(
      "INSERT INTO usuarios (familia_id, nome, email, senha_hash, papel, criado_em) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(dados.familiaId, dados.nome, dados.email.toLowerCase(), dados.senhaHash, dados.papel, agora());
  return buscarUsuarioPorId(Number(info.lastInsertRowid))!;
}

export function buscarUsuarioPorId(id: number): Usuario | null {
  const linha = obterBanco().prepare("SELECT * FROM usuarios WHERE id = ?").get(id) as
    | LinhaUsuario
    | undefined;
  return linha ? mapearUsuario(linha) : null;
}

export function buscarUsuarioPorEmail(
  email: string,
): (Usuario & { senhaHash: string }) | null {
  const linha = obterBanco()
    .prepare("SELECT * FROM usuarios WHERE email = ?")
    .get(email.toLowerCase()) as LinhaUsuario | undefined;
  return linha ? { ...mapearUsuario(linha), senhaHash: linha.senha_hash } : null;
}

export function listarUsuariosDaFamilia(familiaId: number): Usuario[] {
  const linhas = obterBanco()
    .prepare("SELECT * FROM usuarios WHERE familia_id = ? ORDER BY papel, nome")
    .all(familiaId) as LinhaUsuario[];
  return linhas.map(mapearUsuario);
}

// ---------- Sessões ----------

export function criarSessao(tokenHash: string, usuarioId: number, expiraEm: string): void {
  obterBanco()
    .prepare("INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES (?, ?, ?)")
    .run(tokenHash, usuarioId, expiraEm);
}

export function buscarSessao(
  tokenHash: string,
): { usuarioId: number; expiraEm: string } | null {
  const linha = obterBanco()
    .prepare("SELECT usuario_id, expira_em FROM sessoes WHERE token_hash = ?")
    .get(tokenHash) as { usuario_id: number; expira_em: string } | undefined;
  return linha ? { usuarioId: linha.usuario_id, expiraEm: linha.expira_em } : null;
}

export function apagarSessao(tokenHash: string): void {
  obterBanco().prepare("DELETE FROM sessoes WHERE token_hash = ?").run(tokenHash);
}

// ---------- Contatos de confiança e regras ----------

interface LinhaContato {
  id: number;
  familia_id: number;
  nome: string;
  relacao: string;
  telefone: string;
  usuario_id: number | null;
  ativo: number;
}

function mapearContato(linha: LinhaContato): ContatoConfianca {
  return {
    id: linha.id,
    familiaId: linha.familia_id,
    nome: linha.nome,
    relacao: linha.relacao,
    telefone: linha.telefone,
    usuarioId: linha.usuario_id,
    ativo: linha.ativo === 1,
  };
}

export function criarContato(dados: {
  familiaId: number;
  nome: string;
  relacao: string;
  telefone: string;
  usuarioId?: number | null;
}): ContatoConfianca {
  const info = obterBanco()
    .prepare(
      "INSERT INTO contatos_confianca (familia_id, nome, relacao, telefone, usuario_id) VALUES (?, ?, ?, ?, ?)",
    )
    .run(dados.familiaId, dados.nome, dados.relacao, dados.telefone, dados.usuarioId ?? null);
  return buscarContato(dados.familiaId, Number(info.lastInsertRowid))!;
}

export function buscarContato(familiaId: number, id: number): ContatoConfianca | null {
  const linha = obterBanco()
    .prepare("SELECT * FROM contatos_confianca WHERE familia_id = ? AND id = ?")
    .get(familiaId, id) as LinhaContato | undefined;
  return linha ? mapearContato(linha) : null;
}

export function listarContatos(familiaId: number): ContatoConfianca[] {
  const linhas = obterBanco()
    .prepare("SELECT * FROM contatos_confianca WHERE familia_id = ? AND ativo = 1 ORDER BY nome")
    .all(familiaId) as LinhaContato[];
  return linhas.map(mapearContato);
}

export function desativarContato(familiaId: number, id: number): boolean {
  const info = obterBanco()
    .prepare("UPDATE contatos_confianca SET ativo = 0 WHERE familia_id = ? AND id = ?")
    .run(familiaId, id);
  return info.changes > 0;
}

export function buscarRegras(familiaId: number): RegrasFamilia {
  const linha = obterBanco()
    .prepare("SELECT * FROM regras_familia WHERE familia_id = ?")
    .get(familiaId) as
    | {
        familia_id: number;
        limite_confirmacao_centavos: number;
        pausa_segundos: number;
        palavra_familia: string;
      }
    | undefined;
  if (!linha) {
    return {
      familiaId,
      limiteConfirmacaoCentavos: 50000,
      pausaSegundos: 60,
      palavraFamilia: "",
    };
  }
  return {
    familiaId: linha.familia_id,
    limiteConfirmacaoCentavos: linha.limite_confirmacao_centavos,
    pausaSegundos: linha.pausa_segundos,
    palavraFamilia: linha.palavra_familia,
  };
}

export function atualizarRegras(
  familiaId: number,
  dados: Partial<Omit<RegrasFamilia, "familiaId">>,
): RegrasFamilia {
  const atual = buscarRegras(familiaId);
  const novo = { ...atual, ...dados };
  obterBanco()
    .prepare(
      `INSERT INTO regras_familia (familia_id, limite_confirmacao_centavos, pausa_segundos, palavra_familia)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(familia_id) DO UPDATE SET
         limite_confirmacao_centavos = excluded.limite_confirmacao_centavos,
         pausa_segundos = excluded.pausa_segundos,
         palavra_familia = excluded.palavra_familia`,
    )
    .run(familiaId, novo.limiteConfirmacaoCentavos, novo.pausaSegundos, novo.palavraFamilia);
  return buscarRegras(familiaId);
}

// ---------- Histórico e verificações ----------

export function registrarHistoricoPix(
  familiaId: number,
  usuarioId: number,
  valorCentavos: number,
  recebedorNome: string,
): void {
  obterBanco()
    .prepare(
      "INSERT INTO historico_pix (familia_id, usuario_id, valor_centavos, recebedor_nome, criado_em) VALUES (?, ?, ?, ?, ?)",
    )
    .run(familiaId, usuarioId, valorCentavos, recebedorNome, agora());
}

export function mediaHistoricaPix(usuarioId: number): number {
  const linha = obterBanco()
    .prepare(
      "SELECT COALESCE(AVG(valor_centavos), 0) AS media, COUNT(*) AS total FROM historico_pix WHERE usuario_id = ?",
    )
    .get(usuarioId) as { media: number; total: number };
  // Sem histórico, usa uma média conservadora de R$ 150 para não
  // tratar qualquer valor como "normal" no primeiro uso.
  return linha.total === 0 ? 15000 : Math.round(linha.media);
}

export function jaPagouPara(usuarioId: number, recebedorNome: string): boolean {
  const linha = obterBanco()
    .prepare(
      "SELECT COUNT(*) AS total FROM historico_pix WHERE usuario_id = ? AND LOWER(recebedor_nome) = LOWER(?)",
    )
    .get(usuarioId, recebedorNome.trim()) as { total: number };
  return linha.total > 0;
}

export function registrarVerificacao(dados: {
  familiaId: number;
  usuarioId: number;
  tipo: "link" | "texto";
  entradaResumo: string;
  pontuacao: number;
  nivel: NivelRisco;
  sinais: Sinal[];
}): number {
  const info = obterBanco()
    .prepare(
      "INSERT INTO verificacoes (familia_id, usuario_id, tipo, entrada_resumo, pontuacao, nivel, sinais_json, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .run(
      dados.familiaId,
      dados.usuarioId,
      dados.tipo,
      dados.entradaResumo.slice(0, 200),
      dados.pontuacao,
      dados.nivel,
      JSON.stringify(dados.sinais),
      agora(),
    );
  return Number(info.lastInsertRowid);
}

export function listarVerificacoes(familiaId: number, limite = 30) {
  const linhas = obterBanco()
    .prepare(
      "SELECT id, usuario_id, tipo, entrada_resumo, pontuacao, nivel, sinais_json, criado_em FROM verificacoes WHERE familia_id = ? ORDER BY id DESC LIMIT ?",
    )
    .all(familiaId, limite) as {
    id: number;
    usuario_id: number;
    tipo: string;
    entrada_resumo: string;
    pontuacao: number;
    nivel: string;
    sinais_json: string;
    criado_em: string;
  }[];
  return linhas.map((l) => ({
    id: l.id,
    usuarioId: l.usuario_id,
    tipo: l.tipo,
    entradaResumo: l.entrada_resumo,
    pontuacao: l.pontuacao,
    nivel: l.nivel,
    sinais: JSON.parse(l.sinais_json) as Sinal[],
    criadoEm: l.criado_em,
  }));
}

// ---------- Tentativas de Pix e confirmações ----------

interface LinhaTentativa {
  id: number;
  familia_id: number;
  usuario_id: number;
  valor_centavos: number;
  recebedor_nome: string;
  recebedor_novo: number;
  conta_recente_dias: number | null;
  relato_pressao: number;
  pontuacao: number;
  nivel: NivelRisco;
  sinais_json: string;
  status: StatusTentativa;
  pausa_ate: string | null;
  checklist_json: string;
  criada_em: string;
  decidida_em: string | null;
}

function mapearTentativa(linha: LinhaTentativa): TentativaPix {
  return {
    id: linha.id,
    familiaId: linha.familia_id,
    usuarioId: linha.usuario_id,
    valorCentavos: linha.valor_centavos,
    recebedorNome: linha.recebedor_nome,
    recebedorNovo: linha.recebedor_novo === 1,
    contaRecenteDias: linha.conta_recente_dias,
    relatoPressao: linha.relato_pressao === 1,
    pontuacao: linha.pontuacao,
    nivel: linha.nivel,
    sinais: JSON.parse(linha.sinais_json) as Sinal[],
    status: linha.status,
    pausaAte: linha.pausa_ate,
    checklist: JSON.parse(linha.checklist_json) as Record<string, boolean>,
    criadaEm: linha.criada_em,
    decididaEm: linha.decidida_em,
  };
}

export function criarTentativa(dados: {
  familiaId: number;
  usuarioId: number;
  valorCentavos: number;
  recebedorNome: string;
  recebedorNovo: boolean;
  contaRecenteDias: number | null;
  relatoPressao: boolean;
  pontuacao: number;
  nivel: NivelRisco;
  sinais: Sinal[];
  status: StatusTentativa;
  pausaAte: string | null;
}): TentativaPix {
  const info = obterBanco()
    .prepare(
      `INSERT INTO tentativas_pix
       (familia_id, usuario_id, valor_centavos, recebedor_nome, recebedor_novo, conta_recente_dias,
        relato_pressao, pontuacao, nivel, sinais_json, status, pausa_ate, criada_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      dados.familiaId,
      dados.usuarioId,
      dados.valorCentavos,
      dados.recebedorNome,
      dados.recebedorNovo ? 1 : 0,
      dados.contaRecenteDias,
      dados.relatoPressao ? 1 : 0,
      dados.pontuacao,
      dados.nivel,
      JSON.stringify(dados.sinais),
      dados.status,
      dados.pausaAte,
      agora(),
    );
  return buscarTentativa(dados.familiaId, Number(info.lastInsertRowid))!;
}

export function buscarTentativa(familiaId: number, id: number): TentativaPix | null {
  const linha = obterBanco()
    .prepare("SELECT * FROM tentativas_pix WHERE familia_id = ? AND id = ?")
    .get(familiaId, id) as LinhaTentativa | undefined;
  return linha ? mapearTentativa(linha) : null;
}

export function listarTentativas(familiaId: number, limite = 30): TentativaPix[] {
  const linhas = obterBanco()
    .prepare("SELECT * FROM tentativas_pix WHERE familia_id = ? ORDER BY id DESC LIMIT ?")
    .all(familiaId, limite) as LinhaTentativa[];
  return linhas.map(mapearTentativa);
}

export function atualizarTentativa(
  familiaId: number,
  id: number,
  dados: {
    status?: StatusTentativa;
    checklist?: Record<string, boolean>;
    decidida?: boolean;
  },
): TentativaPix | null {
  const atual = buscarTentativa(familiaId, id);
  if (!atual) return null;
  obterBanco()
    .prepare(
      "UPDATE tentativas_pix SET status = ?, checklist_json = ?, decidida_em = ? WHERE familia_id = ? AND id = ?",
    )
    .run(
      dados.status ?? atual.status,
      JSON.stringify(dados.checklist ?? atual.checklist),
      dados.decidida ? agora() : atual.decididaEm,
      familiaId,
      id,
    );
  return buscarTentativa(familiaId, id);
}

interface LinhaConfirmacao {
  id: number;
  familia_id: number;
  tentativa_id: number;
  contato_id: number | null;
  status: Confirmacao["status"];
  motivo: string;
  decidido_por: number | null;
  criado_em: string;
  decidido_em: string | null;
}

function mapearConfirmacao(linha: LinhaConfirmacao): Confirmacao {
  return {
    id: linha.id,
    familiaId: linha.familia_id,
    tentativaId: linha.tentativa_id,
    contatoId: linha.contato_id,
    status: linha.status,
    motivo: linha.motivo,
    decididoPor: linha.decidido_por,
    criadoEm: linha.criado_em,
    decididoEm: linha.decidido_em,
  };
}

export function criarConfirmacao(
  familiaId: number,
  tentativaId: number,
  contatoId: number | null,
): Confirmacao {
  const info = obterBanco()
    .prepare(
      "INSERT INTO confirmacoes (familia_id, tentativa_id, contato_id, criado_em) VALUES (?, ?, ?, ?)",
    )
    .run(familiaId, tentativaId, contatoId, agora());
  return buscarConfirmacao(familiaId, Number(info.lastInsertRowid))!;
}

export function buscarConfirmacao(familiaId: number, id: number): Confirmacao | null {
  const linha = obterBanco()
    .prepare("SELECT * FROM confirmacoes WHERE familia_id = ? AND id = ?")
    .get(familiaId, id) as LinhaConfirmacao | undefined;
  return linha ? mapearConfirmacao(linha) : null;
}

export function listarConfirmacoesPendentes(familiaId: number): Confirmacao[] {
  const linhas = obterBanco()
    .prepare(
      "SELECT * FROM confirmacoes WHERE familia_id = ? AND status = 'pendente' ORDER BY id DESC",
    )
    .all(familiaId) as LinhaConfirmacao[];
  return linhas.map(mapearConfirmacao);
}

export function decidirConfirmacao(
  familiaId: number,
  id: number,
  status: "aprovada" | "recusada",
  motivo: string,
  decididoPor: number,
): Confirmacao | null {
  const info = obterBanco()
    .prepare(
      "UPDATE confirmacoes SET status = ?, motivo = ?, decidido_por = ?, decidido_em = ? WHERE familia_id = ? AND id = ? AND status = 'pendente'",
    )
    .run(status, motivo, decididoPor, agora(), familiaId, id);
  if (info.changes === 0) return null;
  return buscarConfirmacao(familiaId, id);
}

// ---------- Auditoria e notificações ----------

export function registrarAuditoria(dados: {
  familiaId: number;
  atorUsuarioId: number | null;
  atorNome: string;
  acao: string;
  detalhes?: string;
}): void {
  obterBanco()
    .prepare(
      "INSERT INTO auditoria (familia_id, ator_usuario_id, ator_nome, acao, detalhes, criado_em) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(dados.familiaId, dados.atorUsuarioId, dados.atorNome, dados.acao, dados.detalhes ?? "", agora());
}

export function listarAuditoria(familiaId: number, limite = 50): RegistroAuditoria[] {
  const linhas = obterBanco()
    .prepare("SELECT * FROM auditoria WHERE familia_id = ? ORDER BY id DESC LIMIT ?")
    .all(familiaId, limite) as {
    id: number;
    familia_id: number;
    ator_usuario_id: number | null;
    ator_nome: string;
    acao: string;
    detalhes: string;
    criado_em: string;
  }[];
  return linhas.map((l) => ({
    id: l.id,
    familiaId: l.familia_id,
    atorUsuarioId: l.ator_usuario_id,
    atorNome: l.ator_nome,
    acao: l.acao,
    detalhes: l.detalhes,
    criadoEm: l.criado_em,
  }));
}

interface LinhaNotificacao {
  id: number;
  familia_id: number;
  tipo: string;
  destino: string;
  payload: string;
  status: Notificacao["status"];
  tentativas: number;
  proxima_tentativa_em: string | null;
  criada_em: string;
  enviada_em: string | null;
}

function mapearNotificacao(linha: LinhaNotificacao): Notificacao {
  return {
    id: linha.id,
    familiaId: linha.familia_id,
    tipo: linha.tipo,
    destino: linha.destino,
    payload: linha.payload,
    status: linha.status,
    tentativas: linha.tentativas,
    proximaTentativaEm: linha.proxima_tentativa_em,
    criadaEm: linha.criada_em,
    enviadaEm: linha.enviada_em,
  };
}

export function enfileirarNotificacao(
  familiaId: number,
  tipo: string,
  destino: string,
  payload: string,
): Notificacao {
  const info = obterBanco()
    .prepare(
      "INSERT INTO notificacoes (familia_id, tipo, destino, payload, criada_em) VALUES (?, ?, ?, ?, ?)",
    )
    .run(familiaId, tipo, destino, payload, agora());
  const linha = obterBanco()
    .prepare("SELECT * FROM notificacoes WHERE id = ?")
    .get(Number(info.lastInsertRowid)) as LinhaNotificacao;
  return mapearNotificacao(linha);
}

export function listarNotificacoes(familiaId: number, limite = 30): Notificacao[] {
  const linhas = obterBanco()
    .prepare("SELECT * FROM notificacoes WHERE familia_id = ? ORDER BY id DESC LIMIT ?")
    .all(familiaId, limite) as LinhaNotificacao[];
  return linhas.map(mapearNotificacao);
}

export function notificacoesPendentes(agoraIso: string, limite = 20): Notificacao[] {
  const linhas = obterBanco()
    .prepare(
      `SELECT * FROM notificacoes
       WHERE status = 'pendente' AND (proxima_tentativa_em IS NULL OR proxima_tentativa_em <= ?)
       ORDER BY id ASC LIMIT ?`,
    )
    .all(agoraIso, limite) as LinhaNotificacao[];
  return linhas.map(mapearNotificacao);
}

export function marcarNotificacaoEnviada(id: number): void {
  obterBanco()
    .prepare("UPDATE notificacoes SET status = 'enviada', enviada_em = ?, tentativas = tentativas + 1 WHERE id = ?")
    .run(agora(), id);
}

export function marcarNotificacaoFalha(id: number, proximaTentativaEm: string | null): void {
  obterBanco()
    .prepare(
      "UPDATE notificacoes SET tentativas = tentativas + 1, proxima_tentativa_em = ?, status = CASE WHEN ? IS NULL THEN 'falha' ELSE 'pendente' END WHERE id = ?",
    )
    .run(proximaTentativaEm, proximaTentativaEm, id);
}

// ---------- Pânico e treino ----------

export function definirPassoPanico(
  familiaId: number,
  usuarioId: number,
  passoId: string,
  concluido: boolean,
): void {
  obterBanco()
    .prepare(
      `INSERT INTO panico_progresso (familia_id, usuario_id, passo_id, concluido, atualizado_em)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(usuario_id, passo_id) DO UPDATE SET concluido = excluded.concluido, atualizado_em = excluded.atualizado_em`,
    )
    .run(familiaId, usuarioId, passoId, concluido ? 1 : 0, agora());
}

export function progressoPanico(usuarioId: number): Record<string, boolean> {
  const linhas = obterBanco()
    .prepare("SELECT passo_id, concluido FROM panico_progresso WHERE usuario_id = ?")
    .all(usuarioId) as { passo_id: string; concluido: number }[];
  const resultado: Record<string, boolean> = {};
  for (const l of linhas) resultado[l.passo_id] = l.concluido === 1;
  return resultado;
}

export function registrarTreino(dados: {
  familiaId: number;
  usuarioId: number;
  cenarioId: string;
  escolhas: string[];
  pontos: number;
  maximo: number;
}): void {
  obterBanco()
    .prepare(
      "INSERT INTO treino_respostas (familia_id, usuario_id, cenario_id, escolhas_json, pontos, maximo, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(
      dados.familiaId,
      dados.usuarioId,
      dados.cenarioId,
      JSON.stringify(dados.escolhas),
      dados.pontos,
      dados.maximo,
      agora(),
    );
}

export function resumoTreino(usuarioId: number): {
  totalCenarios: number;
  pontos: number;
  maximo: number;
  porCenario: Record<string, { pontos: number; maximo: number }>;
} {
  const linhas = obterBanco()
    .prepare(
      "SELECT cenario_id, MAX(pontos) AS pontos, MAX(maximo) AS maximo FROM treino_respostas WHERE usuario_id = ? GROUP BY cenario_id",
    )
    .all(usuarioId) as { cenario_id: string; pontos: number; maximo: number }[];
  const porCenario: Record<string, { pontos: number; maximo: number }> = {};
  let pontos = 0;
  let maximo = 0;
  for (const l of linhas) {
    porCenario[l.cenario_id] = { pontos: l.pontos, maximo: l.maximo };
    pontos += l.pontos;
    maximo += l.maximo;
  }
  return { totalCenarios: linhas.length, pontos, maximo, porCenario };
}
