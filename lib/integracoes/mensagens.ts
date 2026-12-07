// Interface de envio de mensagens para a família (ex.: WhatsApp).
// Implementação local simulada: registra o envio na fila de
// notificações e considera entregue. Nenhuma credencial real é usada.
// Em produção, esta interface seria implementada com a WhatsApp
// Cloud API oficial da Meta, com templates aprovados.

export interface MensagemFamilia {
  destino: string;
  texto: string;
}

export interface ProvedorMensagens {
  enviar(mensagem: MensagemFamilia): Promise<{ entregue: boolean; detalhe: string }>;
}

export const provedorMensagensLocal: ProvedorMensagens = {
  async enviar(mensagem: MensagemFamilia) {
    if (!mensagem.destino.trim()) {
      return { entregue: false, detalhe: "Destino vazio." };
    }
    // Simulação local: nenhum envio real acontece.
    return { entregue: true, detalhe: "Entrega simulada localmente (sem serviço externo)." };
  },
};
