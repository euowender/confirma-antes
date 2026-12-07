import { jsonErro, jsonOk } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { buscarFamilia, buscarRegras } from "@/lib/repositorios/repositorios";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({
      usuario,
      familia: buscarFamilia(usuario.familiaId),
      regras: buscarRegras(usuario.familiaId),
    });
  } catch (erro) {
    return jsonErro(erro);
  }
}
