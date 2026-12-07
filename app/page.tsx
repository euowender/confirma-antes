import Link from "next/link";
import { usuarioAtual } from "@/lib/auth/atual";

export default async function PaginaInicial() {
  const usuario = await usuarioAtual();
  return (
    <>
      <h1>Pare. Confirme. Proteja quem você ama.</h1>
      <p className="subtitulo">
        O ConfirmaAntes ajuda idosos e pessoas leigas a reconhecer golpes de banco e Pix —
        com verificação de links e mensagens, pausa de segurança antes de pagar, confirmação
        da família e treino prático.
      </p>

      {usuario ? (
        <p>
          Olá, <strong>{usuario.nome}</strong>. Escolha o que você quer fazer:
        </p>
      ) : (
        <div className="alerta info">
          <strong>Para usar, entre com a conta de demonstração.</strong>
          <p>
            Família Exemplo: <code>maria@familiaexemplo.teste</code> (idosa) ou{" "}
            <code>ana@familiaexemplo.teste</code> (filha) — senha <code>confirma123</code>.
          </p>
          <Link className="botao primario" href="/login">Entrar</Link>
        </div>
      )}

      <div className="grade">
        <section className="cartao">
          <h3>Verificar link ou mensagem</h3>
          <p>Recebeu algo estranho? Cole aqui e descubra os sinais de golpe em linguagem simples.</p>
          <Link className="botao primario" href="/verificar">Verificar agora</Link>
        </section>
        <section className="cartao">
          <h3>Pix com pausa de segurança</h3>
          <p>Antes de pagar, o aplicativo avalia o risco, impõe uma pausa e chama a família se precisar.</p>
          <Link className="botao primario" href="/pix">Simular um Pix</Link>
        </section>
        <section className="cartao">
          <h3>Treino antigolpe</h3>
          <p>Pratique com golpes simulados e aprenda os sinais sem correr risco de verdade.</p>
          <Link className="botao primario" href="/treino">Começar o treino</Link>
        </section>
        <section className="cartao">
          <h3>Painel da família</h3>
          <p>Alertas, confirmações pendentes, contatos de confiança e histórico — tudo num lugar só.</p>
          <Link className="botao primario" href="/painel">Abrir o painel</Link>
        </section>
      </div>

      <div className="alerta erro" style={{ marginTop: "1.2rem" }}>
        <strong>Já caiu num golpe?</strong>
        <p>Respire. Existe um roteiro passo a passo para os primeiros minutos — quanto mais cedo, melhor.</p>
        <Link className="botao perigo" href="/panico">Caí num golpe — me ajuda</Link>
      </div>

      <h2>Como funciona</h2>
      <ol>
        <li><strong>Verificar:</strong> cole o link ou a mensagem suspeita e veja os sinais.</li>
        <li><strong>Pausar:</strong> Pix arriscado entra em pausa de segurança com perguntas simples.</li>
        <li><strong>Confirmar:</strong> acima do limite da família, um contato de confiança aprova ou recusa.</li>
        <li><strong>Treinar:</strong> cenários simulados ensinam os sinais antes do golpe de verdade.</li>
      </ol>
      <p className="subtitulo">
        O ConfirmaAntes não é banco, não movimenta dinheiro e não promete proteção absoluta.
        Ele cria fricção, verificação e família por perto — as três coisas que mais atrapalham o golpista.
      </p>
    </>
  );
}
