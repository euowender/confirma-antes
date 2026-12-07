import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BarraInferior, ControlesAcessibilidade, Navegacao } from "./navegacao";
import "./globals.css";

export const metadata: Metadata = {
  title: "ConfirmaAntes — pare, confirme, proteja sua família",
  description:
    "Verificador de links e mensagens, pausa de segurança antes do Pix, confirmação familiar, botão de pânico e treino antigolpe para idosos e pessoas leigas.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#067a52",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <Link href="/" className="logo" aria-label="ConfirmaAntes — início">
            <span className="logo-marca" aria-hidden="true">✓</span>
            Confirma<span>Antes</span>
          </Link>
          <Navegacao />
          <ControlesAcessibilidade />
        </header>
        <main className="conteudo">{children}</main>
        <footer className="rodape">
          ConfirmaAntes · projeto de portfólio · não é banco e não movimenta dinheiro ·
          na dúvida, ligue para o número atrás do seu cartão
        </footer>
        <BarraInferior />
      </body>
    </html>
  );
}
