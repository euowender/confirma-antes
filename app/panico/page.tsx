"use client";

import { useEffect, useState } from "react";
import { api } from "@/app/_lib/cliente";

interface Passo {
  id: string;
  titulo: string;
  descricao: string;
  acaoImediata: string;
}
interface Banco {
  nome: string;
  telefone: string;
  telefoneDescricao: string;
}

export default function PaginaPanico() {
  const [passos, setPassos] = useState<Passo[]>([]);
  const [progresso, setProgresso] = useState<Record<string, boolean>>({});
  const [bancos, setBancos] = useState<Banco[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api<{ passos: Passo[]; progresso: Record<string, boolean>; bancos: Banco[] }>("/api/panico")
      .then((dados) => {
        setPassos(dados.passos);
        setProgresso(dados.progresso);
        setBancos(dados.bancos);
      })
      .catch((e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar."));
  }, []);

  async function alternar(passoId: string, concluido: boolean) {
    setProgresso((p) => ({ ...p, [passoId]: concluido }));
    try {
      const dados = await api<{ progresso: Record<string, boolean> }>("/api/panico", {
        method: "POST",
        body: JSON.stringify({ passoId, concluido }),
      });
      setProgresso(dados.progresso);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  const concluidos = passos.filter((p) => progresso[p.id]).length;

  return (
    <>
      <h1>Caí num golpe. E agora?</h1>
      <p className="subtitulo">
        Respire. Siga os passos na ordem — os primeiros minutos fazem diferença para tentar recuperar o dinheiro.
      </p>
      {erro && <div className="alerta erro" role="alert">{erro}</div>}
      <div className="alerta info">
        <strong>{concluidos} de {passos.length} passos concluídos.</strong>
        <p>Seu progresso fica salvo aqui para você continuar de onde parou.</p>
      </div>

      {passos.map((passo, indice) => (
        <section className="item-lista" key={passo.id}>
          <h3 style={{ marginTop: 0 }}>
            {indice + 1}. {passo.titulo}
          </h3>
          <p>{passo.descricao}</p>
          <label className="caixa-check">
            <input
              type="checkbox"
              checked={progresso[passo.id] ?? false}
              onChange={(e) => alternar(passo.id, e.target.checked)}
            />
            <span>{passo.acaoImediata} — já fiz</span>
          </label>
        </section>
      ))}

      <h2>Telefones oficiais dos bancos</h2>
      <p className="subtitulo">
        Confira sempre o número atrás do seu cartão ou no aplicativo oficial — golpistas divulgam números falsos.
      </p>
      <ul className="lista-limpa">
        {bancos.map((banco) => (
          <li className="item-lista" key={banco.nome}>
            <strong>{banco.nome}</strong>
            <br />
            <a href={`tel:${banco.telefone.replace(/[^\d]/g, "")}`}>{banco.telefone}</a> — {banco.telefoneDescricao}
          </li>
        ))}
      </ul>
    </>
  );
}
