// Interface do provedor de idade de domínio.
// Em produção, uma implementação real consultaria RDAP/WHOIS.
// Neste projeto (sem serviços externos), a implementação local usa
// uma tabela de demonstração e devolve "desconhecido" para o resto —
// o verificador trata idade desconhecida como sinal neutro, nunca
// como prova de segurança.

export interface ProvedorIdadeDominio {
  idadeEmDias(dominio: string): number | null;
}

const IDADES_DEMO: Record<string, number> = {
  "bb.com.br": 9000,
  "caixa.gov.br": 8000,
  "itau.com.br": 8500,
  "bradesco.com.br": 8200,
  "santander.com.br": 7000,
  "nubank.com.br": 4000,
  "gov.br": 9000,
  "bb-seguranca-online.com": 3,
  "caixa-atualizacao.net": 5,
  "nubank-premio.xyz": 2,
  "itau-desbloqueio.top": 4,
};

export const provedorIdadeLocal: ProvedorIdadeDominio = {
  idadeEmDias(dominio: string): number | null {
    return IDADES_DEMO[dominio.toLowerCase()] ?? null;
  },
};
