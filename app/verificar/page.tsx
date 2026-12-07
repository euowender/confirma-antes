"use client";

import { useState } from "react";
import { api } from "@/app/_lib/cliente";

interface Sinal {
  codigo: string;
  titulo: string;
  explicacao: string;
  peso: number;
}
interface Resultado {
  pontuacao: number;
  nivel: "baixo" | "medio" | "alto" | "critico";
  sinais: Sinal[];
  recomendacao: string;
  oQueFazer: string[];
}

const ROTULOS: Record<Resultado["nivel"], string> = {
  baixo: "Parece seguro",
  medio: "Atenção",
  alto: "Risco alto",
  critico: "Provável golpe",
};

export default function PaginaVerificar() {
  const [tipo, setTipo] = useState<"link" | "texto">("texto");
  const [entrada, setEntrada] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);

  async function verificar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setResultado(null);
    setVerificando(true);
    try {
      const corpo = tipo === "link" ? { tipo, url: entrada } : { tipo, texto: entrada };
      const dados = await api<{ resultado: Resultado }>("/api/verificar", {
        method: "POST",
        body: JSON.stringify(corpo),
      });
      setResultado(dados.resultado);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível verificar.");
    } finally {
      setVerificando(false);
    }
  }

  return (
    <>
      <h1>Verificar link ou mensagem</h1>
      <p className="subtitulo">
        Cole aqui o que você recebeu. A verificação não abre o link — ela analisa só o endereço e o texto.
      </p>

      <div className="acoes" role="tablist" aria-label="Tipo de verificação">
        <button type="button" className={`botao ${tipo === "texto" ? "primario" : ""}`} onClick={() => setTipo("texto")}>
          Mensagem
        </button>
        <button type="button" className={`botao ${tipo === "link" ? "primario" : ""}`} onClick={() => setTipo("link")}>
          Link
        </button>
      </div>

      <form onSubmit={verificar} className="cartao" style={{ marginTop: "1rem" }}>
        <label className="campo">
          <span>{tipo === "link" ? "Cole o link aqui" : "Cole a mensagem aqui"}</span>
          {tipo === "link" ? (
            <input
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Ex.: bb-seguranca-online.com"
              required
            />
          ) : (
            <textarea
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Ex.: Mãe, troquei de número. Preciso de um Pix agora…"
              required
            />
          )}
        </label>
        {erro && <div className="alerta erro" role="alert">{erro}</div>}
        <button className="botao primario cheio" type="submit" disabled={verificando}>
          {verificando ? "Verificando…" : "Verificar agora"}
        </button>
        <div className="acoes">
          <button
            type="button"
            className="botao"
            onClick={() => {
              setTipo("texto");
              setEntrada("Dona Maria, aqui é da central de segurança do banco. Detectamos uma compra suspeita. Para proteger seu dinheiro, transfira agora para a conta segura e não conte para ninguém.");
            }}
          >
            Testar com golpe de exemplo
          </button>
          <button
            type="button"
            className="botao"
            onClick={() => {
              setTipo("link");
              setEntrada("https://bb-seguranca-online.com/desbloqueio");
            }}
          >
            Testar link falso
          </button>
        </div>
      </form>

      {resultado && (
        <section aria-live="polite">
          <div className={`alerta ${resultado.nivel}`}>
            <span className={`selo ${resultado.nivel}`}>{ROTULOS[resultado.nivel]} · {resultado.pontuacao}/100</span>
            <p style={{ fontSize: "1.15rem", fontWeight: 750 }}>{resultado.recomendacao}</p>
          </div>
          <h2>Sinais encontrados</h2>
          {resultado.sinais.map((sinal) => (
            <div className="sinal" key={sinal.codigo}>
              <strong>{sinal.titulo}</strong>
              {sinal.explicacao}
            </div>
          ))}
          <h2>O que fazer</h2>
          <ol>
            {resultado.oQueFazer.map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
