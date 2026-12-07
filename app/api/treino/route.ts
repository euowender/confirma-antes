import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { CENARIOS, buscarCenario, pontuarCenario } from "@/lib/dominio/cenarios";
import { erros } from "@/lib/dominio/erros";
import { registrarAuditoria, registrarTreino, resumoTreino } from "@/lib/repositorios/repositorios";
import { treinoSchema } from "@/lib/validacao";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    return jsonOk({
      cenarios: CENARIOS.map((c) => ({
        id: c.id,
        titulo: c.titulo,
        tema: c.tema,
        introducao: c.introducao,
        passos: c.passos,
        licaoFinal: c.licaoFinal,
      })),
      resumo: resumoTreino(usuario.id),
    });
  } catch (erro) {
    return jsonErro(erro);
  }
}

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    const dados = treinoSchema.parse(await lerJson(req));
    const cenario = buscarCenario(dados.cenarioId);
    if (!cenario) throw erros.naoEncontrado("Cenário");
    const resultado = pontuarCenario(cenario, dados.escolhas);
    registrarTreino({
      familiaId: usuario.familiaId,
      usuarioId: usuario.id,
      cenarioId: cenario.id,
      escolhas: dados.escolhas,
      pontos: resultado.pontos,
      maximo: resultado.maximo,
    });
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "treino.concluido",
      detalhes: `Cenário '${cenario.titulo}' concluído com ${resultado.pontos}/${resultado.maximo} pontos.`,
    });
    return jsonOk({ resultado, licaoFinal: cenario.licaoFinal, resumo: resumoTreino(usuario.id) });
  } catch (erro) {
    return jsonErro(erro);
  }
}
