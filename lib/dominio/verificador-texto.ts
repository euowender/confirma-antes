// Verificador de mensagens: procura os sinais clássicos de golpe em
// textos de SMS, WhatsApp e e-mail, e explica cada um em linguagem
// simples. Funciona só com regras locais (sem IA externa): os sinais
// são os padrões que os golpes brasileiros repetem.

import { nivelDePontuacao, type ResultadoVerificacao, type Sinal } from "./tipos";

interface Padrao {
  codigo: string;
  titulo: string;
  explicacao: string;
  peso: number;
  regex: RegExp;
}

const PADROES: Padrao[] = [
  {
    codigo: "urgencia",
    titulo: "Pressa para você não pensar",
    explicacao:
      "A mensagem tenta apressar você ('agora', 'urgente', 'última chance'). Golpista usa pressa para você não ter tempo de conferir.",
    peso: 15,
    regex: /\b(agora|urgente|urgência|imediatamente|hoje mesmo|última chance|ultima chance|expira|vence hoje|nas próximas horas|nas proximas horas)\b/i,
  },
  {
    codigo: "conta_segura",
    titulo: "Pedido de Pix para 'conta segura'",
    explicacao:
      "Banco nenhum pede para você transferir dinheiro para uma 'conta segura' ou 'cofre'. Isso não existe: é o golpe mais comum contra idosos.",
    peso: 35,
    regex: /(conta segura|conta de seguran[çc]a|cofre|conta protegida|transferir para seguran[çc]a|mover (o )?dinheiro para)/i,
  },
  {
    codigo: "pede_senha_codigo",
    titulo: "Pedido de senha ou código",
    explicacao:
      "Banco de verdade nunca pede sua senha, código do SMS ou token. Quem pede isso quer entrar na sua conta.",
    peso: 35,
    regex: /(senha|c[óo]digo (de|do) (sms|verifica[çc][ãa]o|seguran[çc]a)|token|informe o c[óo]digo|me passa o c[óo]digo|digite o c[óo]digo)/i,
  },
  {
    codigo: "ameaca_bloqueio",
    titulo: "Ameaça de bloqueio da conta",
    explicacao:
      "A mensagem assusta dizendo que sua conta será bloqueada ou cancelada. É pressão para você agir sem conferir no aplicativo oficial.",
    peso: 20,
    regex: /(conta (ser[áa]|foi) (bloqueada|suspensa|cancelada)|bloqueio (imediato|da conta)|conta suspensa|cart[ãa]o (ser[áa]|foi) (bloqueado|cancelado)|movimenta[çc][ãa]o suspeita)/i,
  },
  {
    codigo: "falso_suporte",
    titulo: "Falso suporte pedindo acesso ao celular",
    explicacao:
      "Pedir para instalar aplicativo de acesso remoto (AnyDesk, TeamViewer) é o truque para o golpista mexer no seu celular e no seu banco.",
    peso: 30,
    regex: /(anydesk|teamviewer|acesso remoto|instale (o|este) aplicativo|baixe o aplicativo|compartilhe sua tela|suporte t[ée]cnico)/i,
  },
  {
    codigo: "numero_novo",
    titulo: "Parente de número novo pedindo dinheiro",
    explicacao:
      "'Troquei de número' seguido de pedido de Pix é o golpe do falso parente. Ligue para o número antigo da pessoa antes de qualquer pagamento.",
    peso: 25,
    regex: /(troquei de n[úu]mero|mudei de n[úu]mero|novo n[úu]mero|celular (quebrou|caiu|perdi)|salva (esse|este) n[úu]mero)/i,
  },
  {
    codigo: "premio_falso",
    titulo: "Prêmio ou dinheiro inesperado",
    explicacao:
      "Prêmio que você não concorreu, valor a receber ou cashback surpresa: quase sempre é isca para você pagar uma 'taxa' ou passar dados.",
    peso: 20,
    regex: /(voc[êe] (ganhou|foi sorteado|tem (um )?valor a receber)|pr[êe]mio|resgate (seu|agora)|cashback|dinheiro esquecido)/i,
  },
  {
    codigo: "segredo",
    titulo: "Pedido de segredo",
    explicacao:
      "Pedir para você não contar a ninguém serve para a família não perceber o golpe a tempo. Assunto de banco não precisa de segredo.",
    peso: 15,
    regex: /(n[ãa]o (conta|conte|fala|fale|diz|diga|avisa|avise) (pra|para) ningu[ée]m|segredo|n[ãa]o (fala|fale) (pra|para)|entre n[óo]s)/i,
  },
  {
    codigo: "pix_terceiro",
    titulo: "Pix para conta de outra pessoa",
    explicacao:
      "Pedido para pagar na conta de um terceiro ('paga nessa conta aqui') esconde quem recebe de verdade.",
    peso: 15,
    regex: /(paga (nessa|nesta|nessa outra) conta|pix (para|pra) (essa|esta) chave|conta do (meu )?(amigo|colega|funcion[áa]rio))/i,
  },
  {
    codigo: "link_na_mensagem",
    titulo: "Link dentro da mensagem",
    explicacao:
      "Banco não manda link para resolver problema de conta por SMS ou WhatsApp. Abra o aplicativo oficial por conta própria.",
    peso: 10,
    regex: /(https?:\/\/|www\.|bit\.ly|\.com\.br\/|\.net\/|\.xyz|\.top)/i,
  },
];

export function verificarTexto(textoBruto: string): ResultadoVerificacao {
  const texto = textoBruto.trim();
  const sinais: Sinal[] = [];

  for (const padrao of PADROES) {
    if (padrao.regex.test(texto)) {
      sinais.push({
        codigo: padrao.codigo,
        titulo: padrao.titulo,
        explicacao: padrao.explicacao,
        peso: padrao.peso,
      });
    }
  }

  let pontuacao = Math.min(100, sinais.reduce((soma, s) => soma + s.peso, 0));

  // Combinações perigosas pesam mais que a soma: urgência + pedido de
  // dinheiro/código é a assinatura do golpe em andamento.
  const codigos = new Set(sinais.map((s) => s.codigo));
  if (codigos.has("urgencia") && (codigos.has("conta_segura") || codigos.has("pede_senha_codigo") || codigos.has("numero_novo"))) {
    pontuacao = Math.min(100, pontuacao + 15);
    sinais.push({
      codigo: "combinacao_perigosa",
      titulo: "Pressa + pedido de dinheiro ou código",
      explicacao:
        "Juntas, pressa e pedido de dinheiro/código são a assinatura do golpe acontecendo agora. Pare e confirme por outro canal.",
      peso: 15,
    });
  }

  if (sinais.length === 0) {
    pontuacao = 10;
    sinais.push({
      codigo: "sem_sinais",
      titulo: "Nenhum sinal conhecido de golpe neste texto",
      explicacao:
        "Não encontrei os sinais que sei reconhecer. Isso não garante que é verdade: se envolve dinheiro, confirme por outro canal.",
      peso: 0,
    });
  }

  const nivel = nivelDePontuacao(pontuacao);
  const recomendacao =
    nivel === "baixo"
      ? "A mensagem não mostra sinais conhecidos de golpe. Se envolver dinheiro, confirme mesmo assim."
      : nivel === "medio"
        ? "Atenção: há sinais de golpe. Não pague nada e não passe códigos."
        : "Pare. Esta mensagem tem sinais fortes de golpe. Não responda e não pague.";

  const oQueFazer =
    nivel === "baixo"
      ? [
          "Se for pedido de dinheiro, ligue para o número que você já conhecia da pessoa.",
          "Nunca passe senha ou código, mesmo para quem parece do banco.",
        ]
      : [
          "Não responda, não clique em links e não faça Pix.",
          "Ligue para o número antigo da pessoa ou para o banco pelo número atrás do cartão.",
          "Avise alguém da família e mostre a mensagem.",
          "Se já pagou, toque em 'Caí num golpe' aqui no aplicativo agora.",
        ];

  return { pontuacao, nivel, sinais, recomendacao, oQueFazer };
}
