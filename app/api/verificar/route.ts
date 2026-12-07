import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import { verificarLink } from "@/lib/dominio/verificador-link";
import { verificarTexto } from "@/lib/dominio/verificador-texto";
import { registrarAuditoria, registrarVerificacao } from "@/lib/repositorios/repositorios";
import { verificarLinkSchema, verificarTextoSchema } from "@/lib/validacao";
import { z } from "zod";

const corpoSchema = z.union([
  z.object({ tipo: z.literal("link") }).merge(verificarLinkSchema),
  z.object({ tipo: z.literal("texto") }).merge(verificarTextoSchema),
]);

export async function POST(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    const corpo = corpoSchema.parse(await lerJson(req));
    const resultado =
      corpo.tipo === "link" ? verificarLink(corpo.url) : verificarTexto(corpo.texto);
    const entrada = corpo.tipo === "link" ? corpo.url : corpo.texto;
    registrarVerificacao({
      familiaId: usuario.familiaId,
      usuarioId: usuario.id,
      tipo: corpo.tipo,
      entradaResumo: entrada,
      pontuacao: resultado.pontuacao,
      nivel: resultado.nivel,
      sinais: resultado.sinais,
    });
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: `verificacao.${corpo.tipo}`,
      detalhes: `Verificação de ${corpo.tipo} com risco ${resultado.nivel} (${resultado.pontuacao}/100).`,
    });
    return jsonOk({ resultado });
  } catch (erro) {
    return jsonErro(erro);
  }
}
