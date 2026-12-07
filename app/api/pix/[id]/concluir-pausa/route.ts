import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { concluirPausa } from "@/lib/servicos/pix";
import { checklistSchema } from "@/lib/validacao";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const usuario = exigirUsuario(req);
    const { id } = await params;
    const dados = checklistSchema.parse(await lerJson(req));
    const tentativa = concluirPausa(usuario, Number(id), dados.respostas);
    return jsonOk({ tentativa });
  } catch (erro) {
    return jsonErro(erro);
  }
}
