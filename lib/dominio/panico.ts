// Roteiro do botão de pânico "Caí num golpe".
// Ordem pensada para os primeiros minutos: parar o prejuízo, acionar
// o banco (MED do Pix), guardar provas e registrar o boletim.

export interface PassoPanico {
  id: string;
  titulo: string;
  descricao: string;
  acaoImediata: string;
}

export const PASSOS_PANICO: PassoPanico[] = [
  {
    id: "ligar_banco",
    titulo: "Ligue para o seu banco agora",
    descricao:
      "Use o número atrás do cartão ou o aplicativo oficial. Diga que foi vítima de golpe e peça o bloqueio da conta e dos cartões. Quanto mais cedo, maior a chance de travar o dinheiro.",
    acaoImediata: "Ligar para o banco pelo número do cartão",
  },
  {
    id: "med_pix",
    titulo: "Peça a contestação do Pix (MED)",
    descricao:
      "O Banco Central criou o Mecanismo Especial de Devolução (MED): o banco tenta recuperar o dinheiro de Pix feito em golpe. Peça a contestação da transação na mesma ligação e anote o protocolo. O MED é uma tentativa — se o dinheiro já saiu da conta do golpista, pode não voltar.",
    acaoImediata: "Pedir o MED e anotar o protocolo",
  },
  {
    id: "guardar_provas",
    titulo: "Guarde as provas",
    descricao:
      "Tire prints da conversa, do número usado, do comprovante do Pix (com chave e nome de quem recebeu) e de qualquer áudio. Não apague nada ainda.",
    acaoImediata: "Salvar prints e comprovantes",
  },
  {
    id: "boletim_ocorrencia",
    titulo: "Registre o boletim de ocorrência",
    descricao:
      "Faça o boletim na delegacia ou pela internet (delegacia eletrônica do seu estado). Leve os prints e o protocolo do banco. O boletim ajuda o banco e a polícia.",
    acaoImediata: "Registrar o boletim de ocorrência",
  },
  {
    id: "trocar_senhas",
    titulo: "Troque as senhas importantes",
    descricao:
      "Troque a senha do banco (com ajuda da agência, se precisar), do e-mail e do WhatsApp. Ative a verificação em duas etapas onde tiver. Se instalou algum aplicativo a pedido do golpista, desinstale e peça ajuda a um familiar.",
    acaoImediata: "Trocar senhas e desinstalar apps estranhos",
  },
  {
    id: "avisar_familia",
    titulo: "Avise a família",
    descricao:
      "Conte para um familiar de confiança. Golpista às vezes volta se passando por 'recuperador de dinheiro' — desconfie de quem promete recuperar mediante pagamento.",
    acaoImediata: "Contar para um familiar de confiança",
  },
];
