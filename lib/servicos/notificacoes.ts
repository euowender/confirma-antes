import {
  marcarNotificacaoEnviada,
  marcarNotificacaoFalha,
  notificacoesPendentes,
} from "@/lib/repositorios/repositorios";
import { provedorMensagensLocal, type ProvedorMensagens } from "@/lib/integracoes/mensagens";

// Processador da fila de notificações: envia as pendentes com retry
// exponencial simples (1min, 5min, 15min; depois marca falha).
// O provedor é injetável para testes (falha controlada).

const ESPERAS_MS = [60_000, 5 * 60_000, 15 * 60_000];

export async function processarNotificacoes(
  provedor: ProvedorMensagens = provedorMensagensLocal,
  agora: Date = new Date(),
): Promise<{ enviadas: number; falhas: number; reagendadas: number }> {
  const pendentes = notificacoesPendentes(agora.toISOString());
  let enviadas = 0;
  let falhas = 0;
  let reagendadas = 0;

  for (const notificacao of pendentes) {
    try {
      const resultado = await provedor.enviar({
        destino: notificacao.destino,
        texto: notificacao.payload,
      });
      if (resultado.entregue) {
        marcarNotificacaoEnviada(notificacao.id);
        enviadas++;
      } else {
        throw new Error(resultado.detalhe);
      }
    } catch {
      const proximaEspera = ESPERAS_MS[notificacao.tentativas];
      if (proximaEspera === undefined) {
        marcarNotificacaoFalha(notificacao.id, null);
        falhas++;
      } else {
        marcarNotificacaoFalha(
          notificacao.id,
          new Date(agora.getTime() + proximaEspera).toISOString(),
        );
        reagendadas++;
      }
    }
  }

  return { enviadas, falhas, reagendadas };
}
