// Lista curada de bancos brasileiros: domínios oficiais e telefones
// públicos de atendimento. Telefones conferidos em fontes públicas
// (sites oficiais dos bancos e Banco Central) em 07/12/2026.
// Confira sempre o número no cartão ou no aplicativo oficial do banco:
// golpistas divulgam números falsos.

export interface BancoOficial {
  nome: string;
  dominios: string[]; // domínios registráveis oficiais
  marcas: string[]; // nomes usados em sósias
  telefone: string;
  telefoneDescricao: string;
}

export const BANCOS_OFICIAIS: BancoOficial[] = [
  {
    nome: "Banco do Brasil",
    dominios: ["bb.com.br", "bancobrasil.com.br"],
    marcas: ["banco do brasil", "bb"],
    telefone: "0800 729 0001",
    telefoneDescricao: "Central de Relacionamento (capitais: 4004 0001)",
  },
  {
    nome: "Caixa Econômica Federal",
    dominios: ["caixa.gov.br", "caixa.com.br"],
    marcas: ["caixa", "caixa tem"],
    telefone: "0800 104 0104",
    telefoneDescricao: "Atendimento ao correntista (capitais: 4004 0104)",
  },
  {
    nome: "Itaú",
    dominios: ["itau.com.br", "itau.com"],
    marcas: ["itau", "itaú"],
    telefone: "0800 970 4828",
    telefoneDescricao: "Central de atendimento (capitais: 4004 4828)",
  },
  {
    nome: "Bradesco",
    dominios: ["bradesco.com.br"],
    marcas: ["bradesco"],
    telefone: "0800 570 0022",
    telefoneDescricao: "Fone Fácil (capitais: 4002 0022)",
  },
  {
    nome: "Santander",
    dominios: ["santander.com.br"],
    marcas: ["santander"],
    telefone: "0800 702 3535",
    telefoneDescricao: "Central de atendimento (capitais: 4004 3535)",
  },
  {
    nome: "Nubank",
    dominios: ["nubank.com.br", "nu.com.br"],
    marcas: ["nubank", "nu"],
    telefone: "0800 608 6236",
    telefoneDescricao: "Atendimento 24h (prefira o chat no aplicativo oficial)",
  },
  {
    nome: "Inter",
    dominios: ["inter.co", "bancointer.com.br"],
    marcas: ["inter", "banco inter"],
    telefone: "0800 940 0007",
    telefoneDescricao: "Central de atendimento (confira no aplicativo oficial)",
  },
  {
    nome: "Sicoob",
    dominios: ["sicoob.com.br"],
    marcas: ["sicoob"],
    telefone: "0800 756 0101",
    telefoneDescricao: "Central de atendimento (confira no aplicativo oficial)",
  },
  {
    nome: "Sicredi",
    dominios: ["sicredi.com.br"],
    marcas: ["sicredi"],
    telefone: "0800 724 4770",
    telefoneDescricao: "Central de atendimento (confira no aplicativo oficial)",
  },
  {
    nome: "Gov.br / INSS",
    dominios: ["gov.br"],
    marcas: ["gov.br", "inss", "meu inss"],
    telefone: "135",
    telefoneDescricao: "Central do INSS (seg a sáb, 7h às 22h)",
  },
];

export const ENCURTADORES = [
  "bit.ly",
  "t.co",
  "tinyurl.com",
  "goo.gl",
  "encurtador.com.br",
  "rebrand.ly",
  "cutt.ly",
  "is.gd",
  "s.id",
  "l1nq.com",
  "abre.ai",
];

export function todosDominiosOficiais(): string[] {
  return BANCOS_OFICIAIS.flatMap((b) => b.dominios);
}

export function bancoPorDominio(dominio: string): BancoOficial | null {
  const d = dominio.toLowerCase();
  return (
    BANCOS_OFICIAIS.find((b) =>
      b.dominios.some((oficial) => d === oficial || d.endsWith(`.${oficial}`)),
    ) ?? null
  );
}
