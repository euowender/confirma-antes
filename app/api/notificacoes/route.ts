import { jsonErro, jsonOk } from "@/lib/api-helpers";
import { exigirPapel, exigirUsuario } from "@/lib/auth/sessoes";
import { listarNotificacoes } from "@/lib/repositorios/repositorios";
import { processarNotificacoes } from "@/lib/servicos/notificacoes";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({ notificacoes: listarNotificacoes(usuario.familiaId) });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    exigirPapel(usuario, ["familiar", "admin"]);
    const resultado = await processarNotificacoes();
    return jsonOk({ resultado, notificacoes: listarNotificacoes(usuario.familiaId) });
  } catch (erro) {
    return jsonErro(erro);
  }
}
