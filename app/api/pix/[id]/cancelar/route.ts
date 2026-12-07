import { jsonErro, jsonOk } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { cancelarTentativa } from "@/lib/servicos/pix";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const usuario = exigirUsuario(req);
    const { id } = await params;
    const tentativa = cancelarTentativa(usuario, Number(id));
    return jsonOk({ tentativa });
  } catch (erro) {
    return jsonErro(erro);
  }
}
