import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { BANCOS_OFICIAIS } from "@/lib/dominio/bancos";
import { erros } from "@/lib/dominio/erros";
import { PASSOS_PANICO } from "@/lib/dominio/panico";
import { definirPassoPanico, progressoPanico, registrarAuditoria } from "@/lib/repositorios/repositorios";
import { passoPanicoSchema } from "@/lib/validacao";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({
      passos: PASSOS_PANICO,
      progresso: progressoPanico(usuario.id),
      bancos: BANCOS_OFICIAIS.map((b) => ({
        nome: b.nome,
        telefone: b.telefone,
        telefoneDescricao: b.telefoneDescricao,
      })),
    });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    const dados = passoPanicoSchema.parse(await lerJson(req));
    if (!PASSOS_PANICO.some((p) => p.id === dados.passoId)) {
      throw erros.validacao("Passo desconhecido.");
    }
    definirPassoPanico(usuario.familiaId, usuario.id, dados.passoId, dados.concluido);
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: dados.concluido ? "panico.passo_concluido" : "panico.passo_reaberto",
      detalhes: `Passo '${dados.passoId}' do roteiro de pânico ${dados.concluido ? "concluído" : "reaberto"}.`,
    });
    return jsonOk({ progresso: progressoPanico(usuario.id) });
  } catch (erro) {
    return jsonErro(erro);
  }
}
