// Motor de risco de Pix (simulador de transferência).
// Regras ponderadas e transparentes: cada sinal tem peso e explicação
// simples. O resultado decide a fricção aplicada:
//  - baixo: libera com lembrete;
//  - médio: pausa curta + checklist;
//  - alto/crítico: pausa de segurança completa + checklist e, acima
//    do limite da família, confirmação de um contato de confiança.

import { nivelDePontuacao, type NivelRisco, type Sinal } from "./tipos";

export interface EntradaRiscoPix {
  valorCentavos: number;
  mediaHistoricaCentavos: number; // média dos Pix recentes do usuário
  recebedorNovo: boolean;
  contaRecenteDias: number | null; // idade da conta do recebedor, se conhecida
  relatoPressao: boolean; // alguém ligou/mandou mensagem pressionando
  horaDoDia: number; // 0..23 no fuso do usuário
  limiteConfirmacaoCentavos: number;
}

export interface ResultadoRiscoPix {
  pontuacao: number;
  nivel: NivelRisco;
  sinais: Sinal[];
  pausaSegundos: number;
  exigeConfirmacaoFamiliar: boolean;
  checklist: { id: string; pergunta: string }[];
}

export const CHECKLIST_PIX = [
  { id: "conhece_pessoalmente", pergunta: "Você conhece essa pessoa pessoalmente?" },
  { id: "ligacao_pedindo", pergunta: "Alguém ligou ou mandou mensagem pedindo esse Pix?" },
  { id: "promessa_volta", pergunta: "Prometeram que o dinheiro volta depois?" },
  { id: "nome_confere", pergunta: "O nome de quem vai receber é exatamente o da pessoa certa?" },
  { id: "confirmou_outro_canal", pergunta: "Você confirmou por outro canal (ligação para o número conhecido)?" },
] as const;

export function avaliarRiscoPix(entrada: EntradaRiscoPix): ResultadoRiscoPix {
  const sinais: Sinal[] = [];
  const adicionar = (sinal: Sinal) => sinais.push(sinal);

  const valor = entrada.valorCentavos;
  const media = Math.max(entrada.mediaHistoricaCentavos, 1);
  const razao = valor / media;

  if (razao >= 5) {
    adicionar({
      codigo: "valor_muito_acima",
      titulo: "Valor muito acima do seu costume",
      explicacao: `Este Pix é cerca de ${Math.round(razao)} vezes maior que seus Pix recentes. Golpe costuma pedir valor alto de uma vez.`,
      peso: 30,
    });
  } else if (razao >= 3) {
    adicionar({
      codigo: "valor_acima",
      titulo: "Valor acima do seu costume",
      explicacao: `Este Pix é cerca de ${Math.round(razao)} vezes maior que seus Pix recentes. Vale conferir com calma.`,
      peso: 20,
    });
  } else if (razao >= 2) {
    adicionar({
      codigo: "valor_um_pouco_acima",
      titulo: "Valor um pouco acima do costume",
      explicacao: "Este Pix é maior que seus Pix recentes. Sem pressa: confira o recebedor.",
      peso: 10,
    });
  }

  if (entrada.recebedorNovo) {
    adicionar({
      codigo: "recebedor_novo",
      titulo: "Você nunca pagou para essa pessoa",
      explicacao:
        "Recebedor novo merece conferência dobrada: nome completo na tela do banco e confirmação por outro canal.",
      peso: 20,
    });
  }

  if (entrada.contaRecenteDias !== null && entrada.contaRecenteDias <= 30) {
    adicionar({
      codigo: "conta_recente",
      titulo: "Conta de quem recebe é nova",
      explicacao: `A conta do recebedor tem cerca de ${entrada.contaRecenteDias} dia(s). Golpistas abrem contas novas para receber e sumir.`,
      peso: 15,
    });
  }

  if (entrada.relatoPressao) {
    adicionar({
      codigo: "pressao",
      titulo: "Alguém está pressionando você",
      explicacao:
        "Pressa, medo e segredo são as ferramentas do golpista. Banco de verdade nunca pressiona para você transferir agora.",
      peso: 25,
    });
  }

  if (entrada.horaDoDia >= 22 || entrada.horaDoDia < 6) {
    adicionar({
      codigo: "horario_madrugada",
      titulo: "Horário de madrugada",
      explicacao:
        "De madrugada a gente está cansado e decide pior. Se não for emergência de verdade, deixe para o dia seguinte.",
      peso: 10,
    });
  }

  const acimaDoLimite = valor > entrada.limiteConfirmacaoCentavos;
  if (acimaDoLimite) {
    adicionar({
      codigo: "acima_limite_familia",
      titulo: "Acima do limite combinado com a família",
      explicacao:
        "Este valor passa do limite que vocês combinaram. Um contato de confiança precisa confirmar antes.",
      peso: 10,
    });
  }

  const pontuacao = Math.min(100, sinais.reduce((soma, s) => soma + s.peso, 0));
  const nivel = nivelDePontuacao(pontuacao);

  const pausaSegundos = nivel === "baixo" ? 0 : nivel === "medio" ? 30 : 60;
  const exigeConfirmacaoFamiliar = acimaDoLimite || nivel === "critico";

  return {
    pontuacao,
    nivel,
    sinais,
    pausaSegundos,
    exigeConfirmacaoFamiliar,
    checklist: nivel === "baixo" ? [] : CHECKLIST_PIX.map((c) => ({ ...c })),
  };
}

/** Respostas do checklist que indicam perigo (sim para pressão etc.). */
export function checklistIndicaPerigo(respostas: Record<string, boolean>): boolean {
  return (
    respostas["ligacao_pedindo"] === true ||
    respostas["promessa_volta"] === true ||
    respostas["conhece_pessoalmente"] === false ||
    respostas["nome_confere"] === false
  );
}
