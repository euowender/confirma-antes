import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirPapel, exigirUsuario } from "@/lib/auth/sessoes";
import { atualizarRegras, buscarRegras, registrarAuditoria } from "@/lib/repositorios/repositorios";
import { formatarReais, regrasSchema } from "@/lib/validacao";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({ regras: buscarRegras(usuario.familiaId) });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function PUT(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    exigirPapel(usuario, ["familiar", "admin"]);
    const dados = regrasSchema.parse(await lerJson(req));
    const regras = atualizarRegras(usuario.familiaId, dados);
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "regras.atualizadas",
      detalhes: `Limite de confirmação: ${formatarReais(regras.limiteConfirmacaoCentavos)}; pausa mínima: ${regras.pausaSegundos}s.`,
    });
    return jsonOk({ regras });
  } catch (erro) {
    return jsonErro(erro);
  }
}
