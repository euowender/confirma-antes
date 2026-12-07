// Cenários do simulador de treino antigolpe.
// Cada cenário é uma conversa curta com escolhas; a escolha segura
// pontua e o feedback explica o sinal que entregava o golpe.
// Personagens e valores fictícios.

export interface EscolhaCenario {
  id: string;
  texto: string;
  segura: boolean;
  feedback: string;
}

export interface PassoCenario {
  situacao: string;
  escolhas: EscolhaCenario[];
}

export interface Cenario {
  id: string;
  titulo: string;
  tema: string;
  introducao: string;
  passos: PassoCenario[];
  licaoFinal: string;
}

export const CENARIOS: Cenario[] = [
  {
    id: "falso-funcionario",
    titulo: "A ligação da 'central de segurança'",
    tema: "Falso funcionário do banco",
    introducao:
      "O telefone toca. Uma voz educada diz ser da central de segurança do seu banco e avisa que seu cartão foi clonado.",
    passos: [
      {
        situacao:
          "“Dona Maria, detectamos uma compra suspeita de R$ 2.300. Para proteger seu dinheiro, precisamos transferir o saldo para uma conta segura agora.” O que você faz?",
        escolhas: [
          {
            id: "transferir",
            texto: "Seguir as instruções e transferir para a conta segura",
            segura: false,
            feedback:
              "Conta segura não existe. Banco nenhum pede transferência para proteger dinheiro — quem pede isso é o golpista.",
          },
          {
            id: "desligar_ligar_cartao",
            texto: "Desligar e ligar para o número atrás do meu cartão",
            segura: true,
            feedback:
              "Perfeito. Você mudou o canal: ligou para o número que você já tinha. O banco de verdade confirma se há algum problema.",
          },
          {
            id: "pedir_prova",
            texto: "Pedir para ele provar que é do banco falando meu nome e CPF",
            segura: false,
            feedback:
              "Golpistas compram dados vazados e sabem nome e CPF. Isso não prova nada. Desligue e ligue para o número do cartão.",
          },
        ],
      },
      {
        situacao:
          "Ele insiste: “Se desligar, o dinheiro some em 5 minutos e a senhora perde tudo.”",
        escolhas: [
          {
            id: "ceder_pressa",
            texto: "Ficar na ligação, com medo de perder o dinheiro",
            segura: false,
            feedback:
              "A pressa é a arma dele. Dinheiro em conta não some porque você desligou uma ligação.",
          },
          {
            id: "desligar",
            texto: "Desligar mesmo assim e avisar minha filha",
            segura: true,
            feedback:
              "Isso. Desligar quebra o truque: sem pressa, o golpe perde a força.",
          },
        ],
      },
    ],
    licaoFinal:
      "Banco nunca pede Pix ou transferência por telefone. Na dúvida: desligue e ligue para o número atrás do cartão.",
  },
  {
    id: "pix-errado",
    titulo: "“Fiz um Pix errado para você”",
    tema: "Pix errado / devolução falsa",
    introducao:
      "Chega um Pix de R$ 500 na sua conta. Logo depois, uma mensagem: “Moça, mandei errado, devolve para essa outra chave, por favor.”",
    passos: [
      {
        situacao: "A pessoa pede a devolução para uma chave diferente da que enviou. O que você faz?",
        escolhas: [
          {
            id: "devolver_outra_chave",
            texto: "Devolver para a chave que ela passou",
            segura: false,
            feedback:
              "Esse é o golpe: o Pix original pode ser contestado e sair da sua conta depois, e você perde os R$ 500 que devolveu para outra chave.",
          },
          {
            id: "devolver_mesma_origem",
            texto: "Usar a função 'devolver' do banco, para a mesma origem",
            segura: true,
            feedback:
              "Certo. A devolução segura é sempre pela função do banco, de volta para quem enviou — nunca para uma chave nova.",
          },
          {
            id: "ignorar_banco",
            texto: "Falar com o banco pelo aplicativo oficial antes de devolver",
            segura: true,
            feedback:
              "Também é seguro: o banco orienta a devolução do jeito certo e registra o caso.",
          },
        ],
      },
    ],
    licaoFinal:
      "Devolução de Pix errado só pela função 'devolver' do banco, para a mesma origem. Chave nova é golpe.",
  },
  {
    id: "link-falso",
    titulo: "O SMS do 'banco' com link",
    tema: "Link falso (phishing)",
    introducao:
      "Chega um SMS: “BB: sua conta será bloqueada hoje. Regularize agora: bb-seguranca-online.com”.",
    passos: [
      {
        situacao: "O que você faz com essa mensagem?",
        escolhas: [
          {
            id: "clicar",
            texto: "Tocar no link e fazer login para regularizar",
            segura: false,
            feedback:
              "O endereço é bb-seguranca-online.com — o oficial é bb.com.br. A página falsa copia a do banco e rouba sua senha.",
          },
          {
            id: "abrir_app",
            texto: "Apagar o SMS e abrir o aplicativo oficial do banco",
            segura: true,
            feedback:
              "Perfeito. Se houvesse bloqueio de verdade, ele apareceria no aplicativo oficial.",
          },
          {
            id: "ligar_numero_sms",
            texto: "Ligar para o número que veio no SMS",
            segura: false,
            feedback:
              "O número do SMS é do golpista. Ligue só para o número atrás do cartão ou do aplicativo oficial.",
          },
        ],
      },
    ],
    licaoFinal:
      "Banco não manda link para resolver bloqueio. Confira o endereço: o oficial do Banco do Brasil é bb.com.br.",
  },
  {
    id: "falso-suporte",
    titulo: "O 'suporte' que quer mexer no seu celular",
    tema: "Falso suporte com acesso remoto",
    introducao:
      "Uma ligação diz ser do suporte do banco e pede para você instalar um aplicativo para 'verificar a segurança' do celular.",
    passos: [
      {
        situacao: "Ele pede para instalar o AnyDesk e passar o código da tela. O que você faz?",
        escolhas: [
          {
            id: "instalar",
            texto: "Instalar e passar o código, ele parece profissional",
            segura: false,
            feedback:
              "Com o código, ele controla seu celular, abre seu banco e faz Pix como se fosse você. Nunca instale isso a pedido de ligação.",
          },
          {
            id: "recusar_desligar",
            texto: "Recusar, desligar e avisar a família",
            segura: true,
            feedback:
              "Isso. Suporte de banco não acessa seu celular. Acesso remoto a pedido de estranho é golpe.",
          },
        ],
      },
      {
        situacao: "Ele diz: “Sem o acesso, não consigo cancelar a compra suspeita e a senhora vai pagar.”",
        escolhas: [
          {
            id: "ceder",
            texto: "Instalar para não pagar a compra",
            segura: false,
            feedback:
              "Ameaça de prejuízo é pressão. Compra suspeita se resolve no aplicativo oficial ou na agência, nunca com acesso remoto.",
          },
          {
            id: "agencia",
            texto: "Desligar e resolver no aplicativo oficial ou na agência",
            segura: true,
            feedback: "Correto. Canal oficial, sem pressa e sem acesso de estranho ao seu celular.",
          },
        ],
      },
    ],
    licaoFinal:
      "Nunca instale aplicativo de acesso remoto a pedido de ligação. Banco não mexe no seu celular.",
  },
  {
    id: "premio-falso",
    titulo: "“Você ganhou um prêmio!”",
    tema: "Prêmio falso",
    introducao:
      "Uma mensagem no WhatsApp diz que você ganhou um celular no sorteio de uma loja conhecida. Para receber, basta pagar R$ 29,90 de 'frete' via Pix.",
    passos: [
      {
        situacao: "Você não lembra de ter participado de sorteio nenhum. O que faz?",
        escolhas: [
          {
            id: "pagar_frete",
            texto: "Pagar o frete, é só R$ 29,90",
            segura: false,
            feedback:
              "O 'frete' é o golpe: depois vêm novas taxas, e o prêmio nunca existiu. Prêmio de verdade não cobra para entregar.",
          },
          {
            id: "ignorar_bloquear",
            texto: "Ignorar, bloquear o número e avisar a família",
            segura: true,
            feedback: "Certo. Sorteio que você não participou não te premia. Bloquear protege você e os outros.",
          },
          {
            id: "pedir_dados",
            texto: "Pedir os dados da loja para confirmar",
            segura: false,
            feedback:
              "Ele vai mandar dados falsos convincentes. Não negocie com o número: bloqueie e, se quiser, confira no site oficial da loja digitado por você.",
          },
        ],
      },
    ],
    licaoFinal:
      "Prêmio inesperado que cobra taxa é golpe. Loja de verdade não cobra frete de prêmio por Pix para desconhecido.",
  },
  {
    id: "parente-whatsapp",
    titulo: "“Mãe, troquei de número”",
    tema: "Falso parente no WhatsApp",
    introducao:
      "Um número desconhecido, com a foto do seu filho, manda: “Mãe, troquei de número. Preciso de um Pix de R$ 1.200 agora, depois te explico.”",
    passos: [
      {
        situacao: "A foto é do seu filho e a mensagem parece dele. O que você faz?",
        escolhas: [
          {
            id: "mandar_pix",
            texto: "Mandar o Pix, filho não se deixa esperando",
            segura: false,
            feedback:
              "A foto é copiada das redes sociais. Número novo + urgência + Pix é a assinatura do golpe do falso parente.",
          },
          {
            id: "ligar_antigo",
            texto: "Ligar para o número antigo do meu filho",
            segura: true,
            feedback:
              "Perfeito. Uma ligação para o número conhecido desmonta o golpe em segundos.",
          },
          {
            id: "perguntar_palavra",
            texto: "Perguntar a palavra combinada da família",
            segura: true,
            feedback:
              "Também funciona: a palavra combinada em pessoa não está em rede social nenhuma. O golpista não sabe responder.",
          },
        ],
      },
      {
        situacao: "Ele responde: “Não consigo atender, estou no trabalho. Manda logo, é urgente.”",
        escolhas: [
          {
            id: "mandar",
            texto: "Mandar, ele está em apuros",
            segura: false,
            feedback:
              "Recusar ligação é outro sinal do golpe: ele evita a voz porque não é seu filho.",
          },
          {
            id: "esperar_confirmar",
            texto: "Esperar e confirmar com outro familiar",
            segura: true,
            feedback:
              "Isso. Filho de verdade entende a espera. Sem confirmação, sem Pix.",
          },
        ],
      },
    ],
    licaoFinal:
      "Número novo pedindo Pix: ligue para o número antigo ou peça a palavra da família. Sem confirmar, não paga.",
  },
];

export function buscarCenario(id: string): Cenario | null {
  return CENARIOS.find((c) => c.id === id) ?? null;
}

/** Pontuação: cada escolha segura vale 10; insegura vale 0. */
export function pontuarCenario(cenario: Cenario, escolhasIds: string[]): { pontos: number; maximo: number; detalhes: { passo: number; segura: boolean; feedback: string }[] } {
  const detalhes: { passo: number; segura: boolean; feedback: string }[] = [];
  let pontos = 0;
  cenario.passos.forEach((passo, indice) => {
    const escolha = passo.escolhas.find((e) => e.id === escolhasIds[indice]);
    const segura = escolha?.segura ?? false;
    if (segura) pontos += 10;
    detalhes.push({
      passo: indice + 1,
      segura,
      feedback: escolha?.feedback ?? "Você não respondeu este passo.",
    });
  });
  return { pontos, maximo: cenario.passos.length * 10, detalhes };
}
