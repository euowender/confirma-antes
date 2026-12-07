"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, formatarReais, paraCentavos } from "@/app/_lib/cliente";

interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: string;
}
interface Contato {
  id: number;
  nome: string;
  relacao: string;
  telefone: string;
}
interface Tentativa {
  id: number;
  valorCentavos: number;
  recebedorNome: string;
  pontuacao: number;
  nivel: string;
  status: string;
  criadaEm: string;
}
interface Confirmacao {
  id: number;
  tentativaId: number;
  status: string;
  criadoEm: string;
}
interface DadosPainel {
  usuario: Usuario;
  usuarios: Usuario[];
  contatos: Contato[];
  regras: { limiteConfirmacaoCentavos: number; pausaSegundos: number; palavraFamilia: string };
  tentativas: Tentativa[];
  confirmacoesPendentes: Confirmacao[];
  verificacoes: { id: number; tipo: string; entradaResumo: string; nivel: string; pontuacao: number; criadoEm: string }[];
  notificacoes: { id: number; tipo: string; destino: string; status: string; tentativas: number }[];
  auditoria: { id: number; atorNome: string; acao: string; detalhes: string; criadoEm: string }[];
  resumo: { tentativasBloqueadas: number; totalTentativas: number };
}

const ROTULOS_STATUS: Record<string, string> = {
  liberada: "Liberado",
  em_pausa: "Em pausa",
  aguardando_confirmacao: "Aguardando confirmação",
  confirmada: "Confirmado",
  recusada: "Recusado (proteção)",
  cancelada: "Cancelado",
};

export default function PaginaPainel() {
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [motivos, setMotivos] = useState<Record<number, string>>({});
  const [novoContato, setNovoContato] = useState({ nome: "", relacao: "", telefone: "" });
  const [limite, setLimite] = useState("");
  const [palavra, setPalavra] = useState("");

  const carregar = useCallback(async () => {
    try {
      const resposta = await api<DadosPainel>("/api/painel");
      setDados(resposta);
      setLimite(String(resposta.regras.limiteConfirmacaoCentavos / 100));
      setPalavra(resposta.regras.palavraFamilia);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar o painel.");
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function decidir(confirmacaoId: number, decisao: "aprovada" | "recusada") {
    setErro(null);
    try {
      await api(`/api/confirmacoes/${confirmacaoId}/decidir`, {
        method: "POST",
        body: JSON.stringify({ decisao, motivo: motivos[confirmacaoId] ?? "" }),
      });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível decidir.");
    }
  }

  async function adicionarContato(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    try {
      await api("/api/contatos", { method: "POST", body: JSON.stringify(novoContato) });
      setNovoContato({ nome: "", relacao: "", telefone: "" });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível adicionar.");
    }
  }

  async function salvarRegras(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    try {
      await api("/api/regras", {
        method: "PUT",
        body: JSON.stringify({
          limiteConfirmacaoCentavos: paraCentavos(limite),
          palavraFamilia: palavra,
        }),
      });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar as regras.");
    }
  }

  async function processarFila() {
    setErro(null);
    try {
      await api("/api/notificacoes", { method: "POST" });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível processar a fila.");
    }
  }

  async function sair() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => null);
    window.location.href = "/login";
  }

  if (!dados) {
    return (
      <>
        <h1>Painel da família</h1>
        {erro ? (
          <div className="alerta erro" role="alert">
            {erro} <Link href="/login">Entrar</Link>
          </div>
        ) : (
          <p>Carregando…</p>
        )}
      </>
    );
  }

  const podeGerenciar = dados.usuario.papel !== "idoso";
  const tentativaPorId = new Map(dados.tentativas.map((t) => [t.id, t]));

  return (
    <>
      <h1>Painel da família</h1>
      <p className="subtitulo">
        Olá, {dados.usuario.nome}. Tentativas bloqueadas até agora:{" "}
        <strong>{dados.resumo.tentativasBloqueadas}</strong> de {dados.resumo.totalTentativas}.
      </p>
      {erro && <div className="alerta erro" role="alert">{erro}</div>}

      <h2>Confirmações pendentes</h2>
      {dados.confirmacoesPendentes.length === 0 ? (
        <p>Nenhuma confirmação esperando. Tudo tranquilo.</p>
      ) : (
        <ul className="lista-limpa">
          {dados.confirmacoesPendentes.map((confirmacao) => {
            const tentativa = tentativaPorId.get(confirmacao.tentativaId);
            return (
              <li className="item-lista" key={confirmacao.id}>
                <strong>
                  {tentativa
                    ? `${formatarReais(tentativa.valorCentavos)} para ${tentativa.recebedorNome}`
                    : `Tentativa ${confirmacao.tentativaId}`}
                </strong>
                {tentativa && (
                  <p>
                    Risco {tentativa.nivel} ({tentativa.pontuacao}/100). Ligue para a pessoa antes de decidir.
                  </p>
                )}
                {podeGerenciar ? (
                  <>
                    <label className="campo">
                      <span>Motivo (opcional)</span>
                      <input
                        value={motivos[confirmacao.id] ?? ""}
                        onChange={(e) => setMotivos((m) => ({ ...m, [confirmacao.id]: e.target.value }))}
                        placeholder="Ex.: liguei para ela e era golpe"
                      />
                    </label>
                    <div className="acoes">
                      <button type="button" className="botao primario" onClick={() => decidir(confirmacao.id, "aprovada")}>
                        Aprovar
                      </button>
                      <button type="button" className="botao perigo" onClick={() => decidir(confirmacao.id, "recusada")}>
                        Recusar (proteger)
                      </button>
                    </div>
                  </>
                ) : (
                  <p>Aguardando um familiar decidir.</p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <h2>Tentativas recentes</h2>
      {dados.tentativas.length === 0 ? (
        <p>Nenhuma tentativa ainda. <Link href="/pix">Simule um Pix</Link>.</p>
      ) : (
        <ul className="lista-limpa">
          {dados.tentativas.slice(0, 10).map((tentativa) => (
            <li className="item-lista" key={tentativa.id}>
              <strong>{formatarReais(tentativa.valorCentavos)}</strong> para {tentativa.recebedorNome}{" "}
              <span className={`selo ${tentativa.nivel}`}>{tentativa.nivel} · {tentativa.pontuacao}/100</span>
              <br />
              {ROTULOS_STATUS[tentativa.status] ?? tentativa.status} ·{" "}
              {new Date(tentativa.criadaEm).toLocaleString("pt-BR")}
            </li>
          ))}
        </ul>
      )}

      <h2>Contatos de confiança</h2>
      <ul className="lista-limpa">
        {dados.contatos.map((contato) => (
          <li className="item-lista" key={contato.id}>
            <strong>{contato.nome}</strong> {contato.relacao && `(${contato.relacao})`} — {contato.telefone}
          </li>
        ))}
      </ul>
      {podeGerenciar && (
        <form onSubmit={adicionarContato} className="cartao">
          <h3>Adicionar contato de confiança</h3>
          <label className="campo">
            <span>Nome</span>
            <input value={novoContato.nome} onChange={(e) => setNovoContato({ ...novoContato, nome: e.target.value })} required />
          </label>
          <label className="campo">
            <span>Relação (ex.: filha, neto, vizinha)</span>
            <input value={novoContato.relacao} onChange={(e) => setNovoContato({ ...novoContato, relacao: e.target.value })} />
          </label>
          <label className="campo">
            <span>Telefone</span>
            <input value={novoContato.telefone} onChange={(e) => setNovoContato({ ...novoContato, telefone: e.target.value })} required />
          </label>
          <button className="botao primario" type="submit">Adicionar contato</button>
        </form>
      )}

      <h2>Regras da família</h2>
      <div className="cartao">
        <p>
          Pix acima de <strong>{formatarReais(dados.regras.limiteConfirmacaoCentavos)}</strong> pede confirmação.
          Pausa mínima: <strong>{dados.regras.pausaSegundos}s</strong>.
          {dados.regras.palavraFamilia && (
            <>
              {" "}Palavra da família: <strong>{dados.regras.palavraFamilia}</strong> (combine em pessoa, não por mensagem).
            </>
          )}
        </p>
        {podeGerenciar && (
          <form onSubmit={salvarRegras}>
            <label className="campo">
              <span>Limite que pede confirmação (R$)</span>
              <input inputMode="decimal" value={limite} onChange={(e) => setLimite(e.target.value)} />
            </label>
            <label className="campo">
              <span>Palavra da família</span>
              <input value={palavra} onChange={(e) => setPalavra(e.target.value)} placeholder="Ex.: nome do cachorro da infância" />
            </label>
            <button className="botao primario" type="submit">Salvar regras</button>
          </form>
        )}
      </div>

      <h2>Alertas enviados à família</h2>
      {dados.notificacoes.length === 0 ? (
        <p>Nenhum alerta ainda.</p>
      ) : (
        <ul className="lista-limpa">
          {dados.notificacoes.slice(0, 8).map((n) => (
            <li className="item-lista" key={n.id}>
              {n.tipo} → {n.destino} · <strong>{n.status}</strong> ({n.tentativas} tentativa(s))
            </li>
          ))}
        </ul>
      )}
      {podeGerenciar && (
        <button type="button" className="botao" onClick={processarFila}>
          Processar fila de alertas
        </button>
      )}

      <h2>Histórico (auditoria)</h2>
      <ul className="lista-limpa">
        {dados.auditoria.slice(0, 15).map((registro) => (
          <li className="item-lista" key={registro.id}>
            <strong>{registro.atorNome}</strong> — {registro.detalhes}
            <br />
            <small>{new Date(registro.criadoEm).toLocaleString("pt-BR")}</small>
          </li>
        ))}
      </ul>

      <div className="acoes" style={{ marginTop: "1.4rem" }}>
        <button type="button" className="botao" onClick={sair}>Sair</button>
      </div>
    </>
  );
}
