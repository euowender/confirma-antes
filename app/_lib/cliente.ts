// Cliente HTTP das páginas (browser). Lança Error com a mensagem
// amigável devolvida pela API.

export async function api<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch(caminho, {
    headers: { "Content-Type": "application/json", ...(opcoes.headers ?? {}) },
    ...opcoes,
  });
  const dados = (await resposta.json().catch(() => ({}))) as {
    mensagem?: string;
  } & T;
  if (!resposta.ok) {
    throw new Error(dados.mensagem ?? "Algo deu errado. Tente de novo.");
  }
  return dados;
}

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function paraCentavos(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const valor = Number.parseFloat(limpo);
  return Number.isFinite(valor) ? Math.round(valor * 100) : 0;
}
