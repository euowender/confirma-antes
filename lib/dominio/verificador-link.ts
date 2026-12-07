// Verificador de links: analisa uma URL e explica, em linguagem
// simples, os sinais de golpe. Não acessa o site (não faz requisição):
// a análise é sobre o endereço em si, o que é seguro e rápido.

import { BANCOS_OFICIAIS, ENCURTADORES, bancoPorDominio, todosDominiosOficiais } from "./bancos";
import { nivelDePontuacao, type ResultadoVerificacao, type Sinal } from "./tipos";
import { provedorIdadeLocal, type ProvedorIdadeDominio } from "@/lib/integracoes/idade-dominio";

/** Distância de edição (Levenshtein) entre duas strings curtas. */
export function distanciaEdicao(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[m][n];
}

/** Normaliza trocas clássicas de sósia: 0→o, 1→l, rn→m, vv→w etc. */
export function normalizarSusia(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/@/g, "a");
}

/** Extrai o domínio registrável aproximado (últimos 2 ou 3 rótulos). */
export function dominioRegistravel(host: string): string {
  const partes = host.toLowerCase().split(".").filter(Boolean);
  if (partes.length <= 2) return partes.join(".");
  const ultimo = partes[partes.length - 1];
  const penultimo = partes[partes.length - 2];
  // Sufixos compostos comuns no Brasil (com.br, gov.br, org.br...)
  if (ultimo === "br" && ["com", "gov", "org", "net", "edu"].includes(penultimo)) {
    return partes.slice(-3).join(".");
  }
  return partes.slice(-2).join(".");
}

function ehIp(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[");
}

export interface OpcoesVerificadorLink {
  provedorIdade?: ProvedorIdadeDominio;
}

export function verificarLink(
  entradaBruta: string,
  opcoes: OpcoesVerificadorLink = {},
): ResultadoVerificacao {
  const provedorIdade = opcoes.provedorIdade ?? provedorIdadeLocal;
  const sinais: Sinal[] = [];
  const entrada = entradaBruta.trim();

  const adicionar = (sinal: Sinal) => sinais.push(sinal);

  let url: URL;
  try {
    // Esquema estranho (algo:// diferente de http/https) é suspeito por si só.
    if (entrada.includes("://") && !/^https?:\/\//i.test(entrada)) {
      throw new Error("esquema invalido");
    }
    url = new URL(/^https?:\/\//i.test(entrada) ? entrada : `https://${entrada}`);
    if (!/^[a-z0-9.-]+$/i.test(url.hostname) && !ehIp(url.hostname)) {
      throw new Error("host invalido");
    }
  } catch {
    return {
      pontuacao: 60,
      nivel: "alto",
      sinais: [
        {
          codigo: "url_invalida",
          titulo: "Endereço estranho",
          explicacao:
            "Não consegui entender esse endereço. Links de golpe costumam ser confusos de propósito.",
          peso: 60,
        },
      ],
      recomendacao: "Não abra esse link. Apague a mensagem e avise alguém da família.",
      oQueFazer: [
        "Não toque no link.",
        "Apague a mensagem.",
        "Se era de um banco, abra o aplicativo oficial você mesmo, sem usar o link.",
      ],
    };
  }

  const host = url.hostname.toLowerCase();
  const registravel = dominioRegistravel(host);
  const bancoOficial = bancoPorDominio(host);
  const oficiais = todosDominiosOficiais();

  // @ na URL: tudo antes do @ é "usuário" — truque para esconder o destino.
  if (url.username || entrada.includes("@") && !entrada.startsWith("mailto:")) {
    const antesDoArroba = entrada.split("@")[0];
    if (/banco|bb|caixa|itau|bradesco|santander|nubank|gov/i.test(antesDoArroba)) {
      adicionar({
        codigo: "arroba_esconde_destino",
        titulo: "O link esconde o destino de verdade",
        explicacao:
          "Tudo que vem antes do @ é só enfeite. O site de verdade é o que vem depois do @ — e não é o do banco.",
        peso: 45,
      });
    }
  }

  if (ehIp(host)) {
    adicionar({
      codigo: "ip_no_lugar_de_dominio",
      titulo: "Endereço só com números",
      explicacao:
        "Banco de verdade usa nome (como bb.com.br), não um monte de números. Endereço numérico é sinal clássico de golpe.",
      peso: 40,
    });
  }

  if (host.includes("xn--")) {
    adicionar({
      codigo: "punycode",
      titulo: "Letras disfarçadas no endereço",
      explicacao:
        "O endereço usa letras de outro alfabeto que imitam as nossas (o 'xn--' entrega). É um disfarce para parecer o site oficial.",
      peso: 40,
    });
  }

  if (ENCURTADORES.includes(registravel)) {
    adicionar({
      codigo: "encurtador",
      titulo: "Link encurtado esconde o destino",
      explicacao:
        "Links curtos (tipo bit.ly) não mostram para onde você vai. Banco não manda link encurtado para você resolver problema de conta.",
      peso: 25,
    });
  }

  if (url.protocol === "http:") {
    adicionar({
      codigo: "sem_https",
      titulo: "Site sem cadeado (http)",
      explicacao:
        "Páginas de banco usam https (o cadeado). Sem isso, o que você digitar pode ser lido por terceiros.",
      peso: 15,
    });
  }

  // Subdomínio enganoso: marca oficial aparece, mas o domínio final é outro.
  const rotulos = host.split(".");
  const marcaNoSubdominio =
    !bancoOficial &&
    BANCOS_OFICIAIS.some((banco) =>
      banco.dominios.some((d) => host.includes(d) && !registravel.endsWith(d)),
    );
  if (marcaNoSubdominio) {
    adicionar({
      codigo: "subdominio_enganoso",
      titulo: "O nome do banco está no lugar errado",
      explicacao:
        "O endereço coloca o nome do banco no começo para enganar, mas o dono do site é o nome que vem no final — e não é o banco.",
      peso: 50,
    });
  }

  // Sósia: domínio parecido com o oficial, mas não é o oficial.
  if (!bancoOficial) {
    const nomeRegistravel = registravel.split(".")[0];
    for (const oficial of oficiais) {
      const nomeOficial = oficial.split(".")[0];
      const distancia = distanciaEdicao(
        normalizarSusia(nomeRegistravel),
        normalizarSusia(nomeOficial),
      );
      const contemMarca =
        nomeRegistravel.includes(nomeOficial) && nomeRegistravel !== nomeOficial;
      if (distancia <= 2 || contemMarca) {
        const banco = BANCOS_OFICIAIS.find((b) => b.dominios.includes(oficial));
        adicionar({
          codigo: "dominio_sosia",
          titulo: `Parece o site do ${banco?.nome ?? "banco"}, mas não é`,
          explicacao: `O endereço oficial é ${oficial}. Este aqui é ${registravel} — uma imitação feita para você não perceber a diferença.`,
          peso: 50,
        });
        break;
      }
    }
  }

  // Palavras de isca no domínio ou caminho.
  const textoUrl = `${host}${url.pathname}`.toLowerCase();
  const iscas = ["desbloqueio", "atualizacao-cadastral", "conta-segura", "premio", "resgate", "verificacao-urgente", "seguranca-online"];
  const isca = iscas.find((p) => textoUrl.includes(p));
  if (isca && !bancoOficial) {
    adicionar({
      codigo: "palavra_isca",
      titulo: "Palavra de isca no endereço",
      explicacao:
        "Golpistas colocam palavras como 'desbloqueio' ou 'prêmio' no link para apressar você. Banco não resolve isso por link recebido em mensagem.",
      peso: 20,
    });
  }

  if (rotulos.length >= 5) {
    adicionar({
      codigo: "subdominios_demais",
      titulo: "Endereço comprido demais",
      explicacao:
        "Muitos pontos e nomes empilhados servem para esconder o dono de verdade do site.",
      peso: 10,
    });
  }

  // Idade do domínio (quando conhecida).
  const idade = provedorIdade.idadeEmDias(registravel);
  if (idade !== null && idade <= 30 && !bancoOficial) {
    adicionar({
      codigo: "dominio_novo",
      titulo: "Site criado há poucos dias",
      explicacao: `Este endereço foi criado há cerca de ${idade} dia(s). Sites de golpe nascem e somem rápido; o do banco existe há anos.`,
      peso: 25,
    });
  }

  let pontuacao = Math.min(100, sinais.reduce((soma, s) => soma + s.peso, 0));

  if (bancoOficial && sinais.length === 0) {
    pontuacao = 5;
    sinais.push({
      codigo: "dominio_oficial",
      titulo: `É o endereço oficial do ${bancoOficial.nome}`,
      explicacao:
        "O domínio confere com o oficial. Mesmo assim, o hábito mais seguro é abrir o aplicativo do banco por conta própria, sem usar link de mensagem.",
      peso: 0,
    });
  } else if (sinais.length === 0) {
    pontuacao = 20;
    sinais.push({
      codigo: "sem_sinais_conhecidos",
      titulo: "Nenhum sinal conhecido de golpe neste endereço",
      explicacao:
        "Não encontrei os sinais que sei reconhecer. Isso não garante que é seguro: confira quem mandou e, na dúvida, pergunte a alguém da família.",
      peso: 0,
    });
  }

  const nivel = nivelDePontuacao(pontuacao);
  const recomendacao =
    nivel === "baixo"
      ? "O endereço parece legítimo. Mesmo assim, prefira abrir o aplicativo oficial por conta própria."
      : nivel === "medio"
        ? "Cuidado: há sinais de atenção. Não digite senha nem código neste site."
        : "Não abra este link. Ele tem sinais fortes de golpe.";

  const oQueFazer =
    nivel === "baixo"
      ? [
          "Se precisar do banco, abra o aplicativo oficial você mesmo.",
          "Nunca digite senha ou código vindo de link de mensagem.",
        ]
      : [
          "Não toque no link e não digite nada nele.",
          "Apague a mensagem e bloqueie quem mandou.",
          "Avise alguém da família e, se era sobre o banco, ligue para o número atrás do seu cartão.",
        ];

  return { pontuacao, nivel, sinais, recomendacao, oQueFazer };
}
