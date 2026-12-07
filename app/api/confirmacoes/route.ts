import { jsonErro, jsonOk } from "@/lib/api-helpers";
import { exigirPapel, exigirUsuario } from "@/lib/auth/sessoes";
import { buscarTentativa, listarConfirmacoesPendentes } from "@/lib/repositorios/repositorios";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    exigirPapel(usuario, ["familiar", "admin"]);
    const pendentes = listarConfirmacoesPendentes(usuario.familiaId).map((confirmacao) => ({
      confirmacao,
      tentativa: buscarTentativa(usuario.familiaId, confirmacao.tentativaId),
    }));
    return jsonOk({ pendentes });
  } catch (erro) {
    return jsonErro(erro);
  }
}
