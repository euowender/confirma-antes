import { cookies } from "next/headers";
import type { Usuario } from "@/lib/dominio/tipos";
import { apagarSessao, buscarSessao, buscarUsuarioPorId } from "@/lib/repositorios/repositorios";
import { NOME_COOKIE_SESSAO, hashToken } from "./senhas";

// Usuário atual para Server Components (lê o cookie via next/headers).

export async function usuarioAtual(): Promise<Usuario | null> {
  const token = (await cookies()).get(NOME_COOKIE_SESSAO)?.value;
  if (!token) return null;
  const sessao = buscarSessao(hashToken(token));
  if (!sessao) return null;
  if (Date.parse(sessao.expiraEm) <= Date.now()) {
    apagarSessao(hashToken(token));
    return null;
  }
  return buscarUsuarioPorId(sessao.usuarioId);
}
