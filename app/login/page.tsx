"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/app/_lib/cliente";

export default function PaginaLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEntrando(true);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, senha }),
      });
      router.push("/painel");
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <>
      <h1>Entrar</h1>
      <p className="subtitulo">Use sua conta da família. Na demonstração, a senha é <code>confirma123</code>.</p>
      <form onSubmit={entrar} className="cartao" style={{ maxWidth: 520 }}>
        <label className="campo">
          <span>E-mail</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="maria@familiaexemplo.teste"
            required
          />
        </label>
        <label className="campo">
          <span>Senha</span>
          <input
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </label>
        {erro && <div className="alerta erro" role="alert">{erro}</div>}
        <button className="botao primario cheio" type="submit" disabled={entrando}>
          {entrando ? "Entrando…" : "Entrar"}
        </button>
        <div className="acoes">
          <button type="button" className="botao" onClick={() => { setEmail("maria@familiaexemplo.teste"); setSenha("confirma123"); }}>
            Usar conta da Dona Maria
          </button>
          <button type="button" className="botao" onClick={() => { setEmail("ana@familiaexemplo.teste"); setSenha("confirma123"); }}>
            Usar conta da Ana (filha)
          </button>
        </div>
      </form>
    </>
  );
}
