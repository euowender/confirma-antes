import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ErroDominio } from "@/lib/dominio/erros";

// Helpers de resposta das rotas de API: JSON consistente e erros
// traduzidos para mensagens simples, sem vazar detalhes internos.

export function jsonOk(dados: unknown, status = 200, headers?: HeadersInit): NextResponse {
  return NextResponse.json(dados, { status, headers });
}

export function jsonErro(erro: unknown): NextResponse {
  if (erro instanceof ErroDominio) {
    return NextResponse.json(
      { erro: erro.codigo, mensagem: erro.message },
      { status: erro.statusHttp },
    );
  }
  if (erro instanceof ZodError) {
    const primeira = erro.issues[0];
    return NextResponse.json(
      { erro: "validacao", mensagem: primeira?.message ?? "Confira os dados e tente de novo." },
      { status: 422 },
    );
  }
  console.error("[api] erro inesperado", erro);
  return NextResponse.json(
    { erro: "erro_interno", mensagem: "Algo deu errado. Tente de novo em instantes." },
    { status: 500 },
  );
}

export async function lerJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
