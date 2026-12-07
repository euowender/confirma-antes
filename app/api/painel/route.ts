import { jsonErro, jsonOk } from "@/lib/api-helpers";
import { exigirUsuario } from "@/lib/auth/sessoes";
import {
  buscarRegras,
  listarAuditoria,
  listarConfirmacoesPendentes,
  listarContatos,
  listarNotificacoes,
  listarTentativas,
  listarUsuariosDaFamilia,
  listarVerificacoes,
} from "@/lib/repositorios/repositorios";

export async function GET(req: Request) {
  try {
    const usuario = exigirUsuario(req);
    const tentativas = listarTentativas(usuario.familiaId, 50);
    const bloqueadas = tentativas.filter((t) =>
      ["recusada", "cancelada"].includes(t.status),
    ).length;
    return jsonOk({
      usuario,
      usuarios: listarUsuariosDaFamilia(usuario.familiaId),
      contatos: listarContatos(usuario.familiaId),
      regras: buscarRegras(usuario.familiaId),
      tentativas,
      confirmacoesPendentes: listarConfirmacoesPendentes(usuario.familiaId),
      verificacoes: listarVerificacoes(usuario.familiaId),
      notificacoes: listarNotificacoes(usuario.familiaId),
      auditoria: listarAuditoria(usuario.familiaId),
      resumo: {
        tentativasBloqueadas: bloqueadas,
        totalTentativas: tentativas.length,
      },
    });
  } catch (erro) {
    return jsonErro(erro);
  }
}
