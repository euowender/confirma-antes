import { jsonErro, jsonOk, lerJson } from "@/lib/api-helpers";
import { iniciarSessao } from "@/lib/auth/sessoes";
import { verificarSenha } from "@/lib/auth/senhas";
import { erros } from "@/lib/dominio/erros";
import { buscarUsuarioPorEmail, registrarAuditoria } from "@/lib/repositorios/repositorios";
import { loginSchema } from "@/lib/validacao";

export async function POST(req: Request) {
  try {
    const dados = loginSchema.parse(await lerJson(req));
    const usuario = buscarUsuarioPorEmail(dados.email);
    if (!usuario || !verificarSenha(dados.senha, usuario.senhaHash)) {
      throw erros.credenciaisInvalidas();
    }
    registrarAuditoria({
      familiaId: usuario.familiaId,
      atorUsuarioId: usuario.id,
      atorNome: usuario.nome,
      acao: "auth.login",
      detalhes: "Login realizado.",
    });
    const { senhaHash: _ignorar, ...publico } = usuario;
    return jsonOk({ usuario: publico }, 200, { "Set-Cookie": iniciarSessao(usuario.id) });
  } catch (erro) {
    return jsonErro(erro);
  }
}
