"use client";

import { useEffect, useState } from "react";
import { api } from "@/app/_lib/cliente";

interface Escolha {
  id: string;
  texto: string;
  segura: boolean;
  feedback: string;
}
interface Passo {
  situacao: string;
  escolhas: Escolha[];
}
interface Cenario {
  id: string;
  titulo: string;
  tema: string;
  introducao: string;
  passos: Passo[];
  licaoFinal: string;
}
interface Resumo {
  totalCenarios: number;
  pontos: number;
  maximo: number;
  porCenario: Record<string, { pontos: number; maximo: number }>;
}

export default function PaginaTreino() {
  const [cenarios, setCenarios] = useState<Cenario[]>([]);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [ativo, setAtivo] = useState<Cenario | null>(null);
  const [passoAtual, setPassoAtual] = useState(0);
  const [escolhas, setEscolhas] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Escolha | null>(null);
  const [resultado, setResultado] = useState<{ pontos: number; maximo: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api<{ cenarios: Cenario[]; resumo: Resumo }>("/api/treino")
      .then((dados) => {
        setCenarios(dados.cenarios);
        setResumo(dados.resumo);
      })
      .catch((e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar o treino."));
  }, []);

  function comecar(cenario: Cenario) {
    setAtivo(cenario);
    setPassoAtual(0);
    setEscolhas([]);
    setFeedback(null);
    setResultado(null);
  }

  async function escolher(escolha: Escolha) {
    if (!ativo || feedback) return;
    const novas = [...escolhas, escolha.id];
    setEscolhas(novas);
    setFeedback(escolha);
    if (passoAtual === ativo.passos.length - 1) {
      try {
        const dados = await api<{ resultado: { pontos: number; maximo: number }; resumo: Resumo }>("/api/treino", {
          method: "POST",
          body: JSON.stringify({ cenarioId: ativo.id, escolhas: novas }),
        });
        setResultado(dados.resultado);
        setResumo(dados.resumo);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível salvar o treino.");
      }
    }
  }

  function proximo() {
    setFeedback(null);
    setPassoAtual((p) => p + 1);
  }

  if (!ativo) {
    return (
      <>
        <h1>Treino antigolpe</h1>
        <p className="subtitulo">
          Pratique com golpes simulados. Aqui, errar não custa nada — e ensina os sinais para a vida real.
        </p>
        {erro && <div className="alerta erro" role="alert">{erro}</div>}
        {resumo && resumo.totalCenarios > 0 && (
          <div className="alerta baixo">
            <strong>Seu treino até agora: {resumo.pontos} de {resumo.maximo} pontos</strong> em {resumo.totalCenarios} cenário(s).
          </div>
        )}
        <div className="grade">
          {cenarios.map((cenario) => (
            <section className="cartao" key={cenario.id}>
              <span className="selo">{cenario.tema}</span>
              <h3>{cenario.titulo}</h3>
              <p>{cenario.introducao}</p>
              {resumo?.porCenario[cenario.id] && (
                <p>
                  <strong>
                    Melhor resultado: {resumo.porCenario[cenario.id].pontos}/{resumo.porCenario[cenario.id].maximo}
                  </strong>
                </p>
              )}
              <button type="button" className="botao primario" onClick={() => comecar(cenario)}>
                Treinar este golpe
              </button>
            </section>
          ))}
        </div>
      </>
    );
  }

  const passo = ativo.passos[passoAtual];
  const terminou = resultado !== null && passoAtual === ativo.passos.length - 1 && feedback !== null;

  return (
    <>
      <button type="button" className="botao" onClick={() => setAtivo(null)}>
        ← Voltar aos cenários
      </button>
      <h1 style={{ marginTop: "1rem" }}>{ativo.titulo}</h1>
      <p className="subtitulo">{ativo.introducao}</p>
      {erro && <div className="alerta erro" role="alert">{erro}</div>}

      <section className="cartao">
        <span className="selo">
          Passo {passoAtual + 1} de {ativo.passos.length}
        </span>
        <p style={{ fontSize: "1.1rem" }}>{passo.situacao}</p>
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {passo.escolhas.map((escolha) => (
            <button
              key={escolha.id}
              type="button"
              className="botao"
              style={{ justifyContent: "flex-start", textAlign: "left" }}
              onClick={() => escolher(escolha)}
              disabled={feedback !== null}
            >
              {escolha.texto}
            </button>
          ))}
        </div>

        {feedback && (
          <div className={`alerta ${feedback.segura ? "baixo" : "alto"}`} aria-live="polite">
            <strong>{feedback.segura ? "Boa decisão!" : "Cuidado — essa é a armadilha."}</strong>
            <p>{feedback.feedback}</p>
            {!terminou && (
              <button type="button" className="botao primario" onClick={proximo}>
                Continuar
              </button>
            )}
          </div>
        )}

        {terminou && resultado && (
          <div className="alerta info" aria-live="polite">
            <strong>
              Você fez {resultado.pontos} de {resultado.maximo} pontos neste cenário.
            </strong>
            <p>
              <strong>Lição:</strong> {ativo.licaoFinal}
            </p>
            <div className="acoes">
              <button type="button" className="botao primario" onClick={() => setAtivo(null)}>
                Escolher outro cenário
              </button>
              <button type="button" className="botao" onClick={() => comecar(ativo)}>
                Treinar de novo
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
