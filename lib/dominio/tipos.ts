// Tipos centrais do ConfirmaAntes.

export type Papel = "idoso" | "familiar" | "admin";

export interface Familia {
  id: number;
  nome: string;
  criadaEm: string;
}

export interface Usuario {
  id: number;
  familiaId: number;
  nome: string;
  email: string;
  papel: Papel;
  criadoEm: string;
}

export interface ContatoConfianca {
  id: number;
  familiaId: number;
  nome: string;
  relacao: string;
  telefone: string;
  usuarioId: number | null;
  ativo: boolean;
}

export interface RegrasFamilia {
  familiaId: number;
  limiteConfirmacaoCentavos: number;
  pausaSegundos: number;
  palavraFamilia: string;
}

export type NivelRisco = "baixo" | "medio" | "alto" | "critico";

export interface Sinal {
  codigo: string;
  titulo: string;
  explicacao: string;
  peso: number;
}

export interface ResultadoVerificacao {
  pontuacao: number; // 0..100
  nivel: NivelRisco;
  sinais: Sinal[];
  recomendacao: string;
  oQueFazer: string[];
}

export type StatusTentativa =
  | "liberada"
  | "em_pausa"
  | "aguardando_confirmacao"
  | "confirmada"
  | "recusada"
  | "cancelada";

export interface TentativaPix {
  id: number;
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
  checklist: Record<string, boolean>;
  criadaEm: string;
  decididaEm: string | null;
}

export interface Confirmacao {
  id: number;
  familiaId: number;
  tentativaId: number;
  contatoId: number | null;
  status: "pendente" | "aprovada" | "recusada";
  motivo: string;
  decididoPor: number | null;
  criadoEm: string;
  decididoEm: string | null;
}

export interface RegistroAuditoria {
  id: number;
  familiaId: number;
  atorUsuarioId: number | null;
  atorNome: string;
  acao: string;
  detalhes: string;
  criadoEm: string;
}

export interface Notificacao {
  id: number;
  familiaId: number;
  tipo: string;
  destino: string;
  payload: string;
  status: "pendente" | "enviada" | "falha";
  tentativas: number;
  proximaTentativaEm: string | null;
  criadaEm: string;
  enviadaEm: string | null;
}

export function nivelDePontuacao(pontuacao: number): NivelRisco {
  if (pontuacao >= 75) return "critico";
  if (pontuacao >= 50) return "alto";
  if (pontuacao >= 25) return "medio";
  return "baixo";
}

export function rotuloNivel(nivel: NivelRisco): string {
  return {
    baixo: "Parece seguro",
    medio: "Atenção",
    alto: "Risco alto",
    critico: "Provável golpe",
  }[nivel];
}
