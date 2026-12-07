import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { listarTentativas } from "@/lib/repositorios/repositorios";
import { criarTentativaPix } from "@/lib/servicos/pix";
import { tentativaPixSchema } from "@/lib/validacao";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({ tentativas: listarTentativas(usuario.familiaId) });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    const dados = tentativaPixSchema.parse(await lerJson(req));
    const resultado = criarTentativaPix(usuario, {
      valorCentavos: dados.valorCentavos,
      recebedorNome: dados.recebedorNome,
      contaRecenteDias: dados.contaRecenteDias ?? null,
      relatoPressao: dados.relatoPressao,
    });
    return jsonOk(resultado, 201);
  } catch (erro) {
    return jsonErro(erro);
  }
}
