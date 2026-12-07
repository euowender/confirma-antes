import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { decidirConfirmacaoFamiliar } from "@/lib/servicos/pix";
import { decisaoConfirmacaoSchema } from "@/lib/validacao";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const usuario = exigirUsuario(req);
    const { id } = await params;
    const dados = decisaoConfirmacaoSchema.parse(await lerJson(req));
    const resultado = decidirConfirmacaoFamiliar(usuario, Number(id), dados.decisao, dados.motivo);
    return jsonOk(resultado);
  } catch (erro) {
    return jsonErro(erro);
  }
}
