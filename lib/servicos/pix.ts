import { erros } from "@/lib/dominio/erros";
import { avaliarRiscoPix, checklistIndicaPerigo, type ResultadoRiscoPix } from "@/lib/dominio/risco-pix";
import type { TentativaPix, Usuario } from "@/lib/dominio/tipos";
import {
  atualizarTentativa,
  buscarRegras,
  buscarTentativa,
  criarConfirmacao,
  criarTentativa,
  decidirConfirmacao,
  enfileirarNotificacao,
  jaPagouPara,
  listarContatos,
  mediaHistoricaPix,
  registrarAuditoria,
  registrarHistoricoPix,
} from "@/lib/repositorios/repositorios";
import { formatarReais } from "@/lib/validacao";

// Serviço de Pix simulado: avalia o risco, aplica a pausa de
// segurança no servidor (não dá para pular pelo navegador) e, quando
// a regra da família exige, pede confirmação a um contato de
// confiança. Nenhum dinheiro se move: é uma simulação de proteção.

export interface EntradaTentativa {
  valorCentavos: number;
  recebedorNome: string;
  contaRecenteDias?: number | null;
  relatoPressao?: boolean;
  horaDoDia?: number; // injetável para testes
  agora?: Date; // injetável para testes
}

export interface ResultadoTentativa {
  tentativa: TentativaPix;
  risco: ResultadoRiscoPix;
}

export function criarTentativaPix(
  usuario: Usuario,
  entrada: EntradaTentativa,
): ResultadoTentativa {
  const agora = entrada.agora ?? new Date();
  const regras = buscarRegras(usuario.familiaId);
  const recebedorNovo = !jaPagouPara(usuario.id, entrada.recebedorNome);

  const risco = avaliarRiscoPix({
    valorCentavos: entrada.valorCentavos,
    mediaHistoricaCentavos: mediaHistoricaPix(usuario.id),
    recebedorNovo,
    contaRecenteDias: entrada.contaRecenteDias ?? null,
    relatoPressao: entrada.relatoPressao ?? false,
    horaDoDia: entrada.horaDoDia ?? agora.getHours(),
    limiteConfirmacaoCentavos: regras.limiteConfirmacaoCentavos,
  });

  // A pausa configurada pela família pode ser maior que a do motor,
  // nunca menor quando o risco pede pausa.
  const pausaSegundos =
    risco.pausaSegundos > 0 ? Math.max(risco.pausaSegundos, regras.pausaSegundos) : 0;
  const pausaAte =
    pausaSegundos > 0 ? new Date(agora.getTime() + pausaSegundos * 1000).toISOString() : null;

  const statusInicial =
    risco.nivel === "baixo" && !risco.exigeConfirmacaoFamiliar
      ? "liberada"
      : pausaSegundos > 0
        ? "em_pausa"
        : "aguardando_confirmacao";

  const tentativa = criarTentativa({
    familiaId: usuario.familiaId,
    usuarioId: usuario.id,
    valorCentavos: entrada.valorCentavos,
    recebedorNome: entrada.recebedorNome.trim(),
    recebedorNovo,
    contaRecenteDias: entrada.contaRecenteDias ?? null,
    relatoPressao: entrada.relatoPressao ?? false,
    pontuacao: risco.pontuacao,
    nivel: risco.nivel,
    sinais: risco.sinais,
    status: statusInicial,
    pausaAte,
  });

  registrarAuditoria({
    familiaId: usuario.familiaId,
    atorUsuarioId: usuario.id,
    atorNome: usuario.nome,
    acao: "pix.tentativa_criada",
    detalhes: `Pix simulado de ${formatarReais(entrada.valorCentavos)} para ${tentativa.recebedorNome} — risco ${risco.nivel} (${risco.pontuacao}/100), status ${statusInicial}.`,
  });

  if (risco.nivel === "alto" || risco.nivel === "critico") {
    alertarFamilia(usuario, tentativa, risco);
  }

  if (statusInicial === "liberada") {
    registrarHistoricoPix(
      usuario.familiaId,
      usuario.id,
      entrada.valorCentavos,
      tentativa.recebedorNome,
    );
  }

  return { tentativa, risco: { ...risco, pausaSegundos } };
}

function alertarFamilia(usuario: Usuario, tentativa: TentativaPix, risco: ResultadoRiscoPix): void {
  const contatos = listarContatos(usuario.familiaId);
  for (const contato of contatos) {
    enfileirarNotificacao(
      usuario.familiaId,
      "alerta_pix_risco",
      contato.telefone,
      `ConfirmaAntes: ${usuario.nome} está tentando um Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome} (risco ${risco.nivel}). Ligue para ele(a) antes de qualquer pagamento.`,
    );
  }
  registrarAuditoria({
    familiaId: usuario.familiaId,
    atorUsuarioId: null,
    atorNome: "ConfirmaAntes",
    acao: "familia.alerta_enfileirado",
    detalhes: `Alerta de Pix de risco ${risco.nivel} enfileirado para ${contatos.length} contato(s) de confiança.`,
  });
}

/**
 * Conclui a pausa: exige pausa vencida e checklist respondido.
 * Se o checklist indica perigo, a tentativa é recusada com registro.
 * Se a família exige confirmação, cria a solicitação e aguarda.
 */
export function concluirPausa(
  usuario: Usuario,
  tentativaId: number,
  respostas: Record<string, boolean>,
  agora: Date = new Date(),
): TentativaPix {
  const tentativa = buscarTentativa(usuario.familiaId, tentativaId);
  if (!tentativa) throw erros.naoEncontrado("Tentativa");
  if (tentativa.usuarioId !== usuario.id && usuario.papel === "idoso") {
    throw erros.semPermissao();
  }
  if (tentativa.status !== "em_pausa") {
    throw erros.conflito("Esta tentativa não está em pausa.");
  }
  if (tentativa.pausaAte && Date.parse(tentativa.pausaAte) > agora.getTime()) {
    const restantes = Math.ceil((Date.parse(tentativa.pausaAte) - agora.getTime()) / 1000);
    throw erros.pausaAtiva(restantes);
  }

  if (checklistIndicaPerigo(respostas)) {
    const recusada = atualizarTentativa(usuario.familiaId, tentativaId, {
      status: "recusada",
      checklist: respostas,
      decidida: true,
    })!;
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "pix.recusada_checklist",
      detalhes: `Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome} recusado: o checklist indicou perigo.`,
    });
    return recusada;
  }

  const regras = buscarRegras(usuario.familiaId);
  const exigeConfirmacao =
    tentativa.valorCentavos > regras.limiteConfirmacaoCentavos || tentativa.nivel === "critico";

  if (exigeConfirmacao) {
    const contatos = listarContatos(usuario.familiaId);
    const contato = contatos[0] ?? null;
    criarConfirmacao(usuario.familiaId, tentativaId, contato?.id ?? null);
    const aguardando = atualizarTentativa(usuario.familiaId, tentativaId, {
      status: "aguardando_confirmacao",
      checklist: respostas,
    })!;
    if (contato) {
      enfileirarNotificacao(
        usuario.familiaId,
        "confirmacao_solicitada",
        contato.telefone,
        `ConfirmaAntes: ${usuario.nome} quer fazer um Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome}. Abra o painel da família para aprovar ou recusar.`,
      );
    }
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "pix.confirmacao_solicitada",
      detalhes: `Confirmação solicitada para Pix de ${formatarReais(tentativa.valorCentavos)} (limite da família: ${formatarReais(regras.limiteConfirmacaoCentavos)}).`,
    });
    return aguardando;
  }

  const liberada = atualizarTentativa(usuario.familiaId, tentativaId, {
    status: "liberada",
    checklist: respostas,
    decidida: true,
  })!;
  registrarHistoricoPix(
    usuario.familiaId,
    tentativa.usuarioId,
    tentativa.valorCentavos,
    tentativa.recebedorNome,
  );
  registrarAuditoria({
    familiaId: usuario.familiaId,
    atorUsuarioId: usuario.id,
    atorNome: usuario.nome,
    acao: "pix.liberada_apos_pausa",
    detalhes: `Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome} liberado após pausa e checklist sem perigo.`,
  });
  return liberada;
}

export function cancelarTentativa(usuario: Usuario, tentativaId: number): TentativaPix {
  const tentativa = buscarTentativa(usuario.familiaId, tentativaId);
  if (!tentativa) throw erros.naoEncontrado("Tentativa");
  if (["confirmada", "recusada", "cancelada"].includes(tentativa.status)) {
    throw erros.conflito("Esta tentativa já foi encerrada.");
  }
  const cancelada = atualizarTentativa(usuario.familiaId, tentativaId, {
    status: "cancelada",
    decidida: true,
  })!;
  registrarAuditoria({
    familiaId: usuario.familiaId,
    atorUsuarioId: usuario.id,
    atorNome: usuario.nome,
    acao: "pix.cancelada",
    detalhes: `Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome} cancelado por ${usuario.nome}.`,
  });
  return cancelada;
}

export function decidirConfirmacaoFamiliar(
  usuario: Usuario,
  confirmacaoId: number,
  decisao: "aprovada" | "recusada",
  motivo: string,
): { tentativa: TentativaPix } {
  if (usuario.papel === "idoso") {
    throw erros.semPermissao();
  }
  const confirmacao = decidirConfirmacao(
    usuario.familiaId,
    confirmacaoId,
    decisao,
    motivo,
    usuario.id,
  );
  if (!confirmacao) throw erros.naoEncontrado("Confirmação pendente");

  const tentativa = buscarTentativa(usuario.familiaId, confirmacao.tentativaId);
  if (!tentativa) throw erros.naoEncontrado("Tentativa");

  const atualizada = atualizarTentativa(usuario.familiaId, tentativa.id, {
    status: decisao === "aprovada" ? "confirmada" : "recusada",
    decidida: true,
  })!;

  if (decisao === "aprovada") {
    registrarHistoricoPix(
      usuario.familiaId,
      tentativa.usuarioId,
      tentativa.valorCentavos,
      tentativa.recebedorNome,
    );
  }

  registrarAuditoria({
    familiaId: usuario.familiaId,
    atorUsuarioId: usuario.id,
    atorNome: usuario.nome,
    acao: decisao === "aprovada" ? "pix.confirmada_familia" : "pix.recusada_familia",
    detalhes: `Pix de ${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome} ${decisao === "aprovada" ? "aprovado" : "recusado"} por ${usuario.nome}.${motivo ? ` Motivo: ${motivo}` : ""}`,
  });

  return { tentativa: atualizada };
}
