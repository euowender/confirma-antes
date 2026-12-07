"use client";

import { useEffect, useRef, useState } from "react";
import { api, formatarReais, paraCentavos } from "@/app/_lib/cliente";

interface Sinal {
  codigo: string;
  titulo: string;
  explicacao: string;
  peso: number;
}
interface Tentativa {
  id: number;
  valorCentavos: number;
  recebedorNome: string;
  pontuacao: number;
  nivel: string;
  sinais: Sinal[];
  status: string;
  pausaAte: string | null;
}
interface Risco {
  pontuacao: number;
  nivel: string;
  sinais: Sinal[];
  pausaSegundos: number;
  exigeConfirmacaoFamiliar: boolean;
  checklist: { id: string; pergunta: string }[];
}

const ROTULOS_STATUS: Record<string, string> = {
  liberada: "Liberado (simulação)",
  em_pausa: "Em pausa de segurança",
  aguardando_confirmacao: "Aguardando confirmação da família",
  confirmada: "Confirmado pela família",
  recusada: "Recusado para sua proteção",
  cancelada: "Cancelado",
};

export default function PaginaPix() {
  const [valor, setValor] = useState("4800");
  const [recebedor, setRecebedor] = useState("");
  const [pressao, setPressao] = useState(false);
  const [tentativa, setTentativa] = useState<Tentativa | null>(null);
  const [risco, setRisco] = useState<Risco | null>(null);
  const [respostas, setRespostas] = useState<Record<string, boolean>>({});
  const [restante, setRestante] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!tentativa?.pausaAte || tentativa.status !== "em_pausa") return;
    const atualizar = () => {
      const segundos = Math.max(0, Math.ceil((Date.parse(tentativa.pausaAte!) - Date.now()) / 1000));
      setRestante(segundos);
    };
    atualizar();
    timer.current = setInterval(atualizar, 500);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [tentativa]);

  async function simular(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const dados = await api<{ tentativa: Tentativa; risco: Risco }>("/api/pix", {
        method: "POST",
        body: JSON.stringify({
          valorCentavos: paraCentavos(valor),
          recebedorNome: recebedor,
          relatoPressao: pressao,
        }),
      });
      setTentativa(dados.tentativa);
      setRisco(dados.risco);
      setRespostas({});
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível simular.");
    } finally {
      setEnviando(false);
    }
  }

  async function concluirPausa() {
    if (!tentativa) return;
    setErro(null);
    try {
      const dados = await api<{ tentativa: Tentativa }>(`/api/pix/${tentativa.id}/concluir-pausa`, {
        method: "POST",
        body: JSON.stringify({ respostas }),
      });
      setTentativa(dados.tentativa);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    }
  }

  async function cancelar() {
    if (!tentativa) return;
    try {
      const dados = await api<{ tentativa: Tentativa }>(`/api/pix/${tentativa.id}/cancelar`, { method: "POST" });
      setTentativa(dados.tentativa);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível cancelar.");
    }
  }

  return (
    <>
      <h1>Pix com pausa de segurança</h1>
      <p className="subtitulo">
        Simulação: nenhum dinheiro se move. O ConfirmaAntes avalia o risco antes de você pagar no banco de verdade.
      </p>

      <form onSubmit={simular} className="cartao">
        <label className="campo">
          <span>Valor do Pix (R$)</span>
          <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} required />
        </label>
        <label className="campo">
          <span>Quem vai receber? (nome completo)</span>
          <input value={recebedor} onChange={(e) => setRecebedor(e.target.value)} placeholder="Ex.: Ana Souza" required />
        </label>
        <label className="caixa-check">
          <input type="checkbox" checked={pressao} onChange={(e) => setPressao(e.target.checked)} />
          <span>Alguém ligou ou mandou mensagem me pressionando para fazer este Pix</span>
        </label>
        {erro && <div className="alerta erro" role="alert">{erro}</div>}
        <button className="botao primario cheio" type="submit" disabled={enviando}>
          {enviando ? "Avaliando…" : "Avaliar este Pix"}
        </button>
      </form>

      {tentativa && risco && (
        <section aria-live="polite" style={{ marginTop: "1.2rem" }}>
          <div className={`alerta ${tentativa.nivel}`}>
            <span className={`selo ${tentativa.nivel}`}>
              Risco {tentativa.nivel} · {tentativa.pontuacao}/100
            </span>
            <p style={{ fontSize: "1.15rem", fontWeight: 750 }}>
              {formatarReais(tentativa.valorCentavos)} para {tentativa.recebedorNome} — {ROTULOS_STATUS[tentativa.status] ?? tentativa.status}
            </p>
          </div>

          {tentativa.sinais.map((sinal) => (
            <div className="sinal" key={sinal.codigo}>
              <strong>{sinal.titulo}</strong>
              {sinal.explicacao}
            </div>
          ))}

          {tentativa.status === "em_pausa" && (
            <div className="cartao">
              <h3>Pausa de segurança</h3>
              <p>Respire. O golpista vive da sua pressa — esta pausa é sua proteção.</p>
              <div className="contagem" aria-live="polite">{restante}s</div>
              <h3>Responda com calma</h3>
              {risco.checklist.map((item) => (
                <label className="caixa-check" key={item.id}>
                  <input
                    type="checkbox"
                    checked={respostas[item.id] ?? false}
                    onChange={(e) => setRespostas((r) => ({ ...r, [item.id]: e.target.checked }))}
                  />
                  <span>{item.pergunta}</span>
                </label>
              ))}
              <div className="acoes">
                <button type="button" className="botao primario" onClick={concluirPausa} disabled={restante > 0}>
                  {restante > 0 ? `Aguarde ${restante}s` : "Continuar com calma"}
                </button>
                <button type="button" className="botao perigo" onClick={cancelar}>
                  Cancelar este Pix
                </button>
              </div>
            </div>
          )}

          {tentativa.status === "aguardando_confirmacao" && (
            <div className="alerta info">
              <strong>Confirmação pedida à família.</strong>
              <p>Um contato de confiança precisa aprovar no painel da família. Enquanto isso, não pague no banco.</p>
            </div>
          )}
          {tentativa.status === "liberada" && (
            <div className="alerta baixo">
              <strong>Parece seguro.</strong>
              <p>Confira o nome de quem recebe na tela do banco antes de confirmar com sua senha.</p>
            </div>
          )}
          {tentativa.status === "confirmada" && (
            <div className="alerta baixo">
              <strong>A família confirmou.</strong>
              <p>Você pode seguir no aplicativo do banco, conferindo o nome do recebedor.</p>
            </div>
          )}
          {tentativa.status === "recusada" && (
            <div className="alerta alto">
              <strong>Pix recusado para sua proteção.</strong>
              <p>Os sinais indicaram perigo. Se alguém insistir, ligue para um familiar ou para o banco pelo número do cartão.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
