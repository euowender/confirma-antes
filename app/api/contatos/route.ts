import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirPapel, exigirUsuario } from "@/lib/auth/sessoes";
import { erros } from "@/lib/dominio/erros";
import {
  criarContato,
  desativarContato,
  listarContatos,
  registrarAuditoria,
} from "@/lib/repositorios/repositorios";
import { contatoSchema } from "@/lib/validacao";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({ contatos: listarContatos(usuario.familiaId) });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    exigirPapel(usuario, ["familiar", "admin"]);
    const dados = contatoSchema.parse(await lerJson(req));
    const contato = criarContato({ familiaId: usuario.familiaId, ...dados });
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "contato.criado",
      detalhes: `Contato de confiança ${contato.nome} (${contato.relacao || "sem relação informada"}) adicionado.`,
    });
    return jsonOk({ contato }, 201);
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function DELETE(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    exigirPapel(usuario, ["familiar", "admin"]);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!id || !desativarContato(usuario.familiaId, id)) {
      throw erros.naoEncontrado("Contato");
    }
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "contato.desativado",
      detalhes: `Contato de confiança ${id} desativado.`,
    });
    return jsonOk({ ok: true });
  } catch (erro) {
    return jsonErro(erro);
  }
}
