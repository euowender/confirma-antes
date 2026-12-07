"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ITENS = [
  { href: "/", rotulo: "Início", icone: "M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5" },
  { href: "/verificar", rotulo: "Verificar", icone: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5L21 21" },
  { href: "/pix", rotulo: "Pix seguro", icone: "M12 3v18M7 8c0-1.7 2.2-3 5-3s5 1.3 5 3-2 2.6-5 3.2S7 13 7 15s2.2 3 5 3 5-1.3 5-3" },
  { href: "/treino", rotulo: "Treino", icone: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm-3 9l2.2 2.2L15.5 10" },
  { href: "/painel", rotulo: "Família", icone: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6.5 9c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M17.8 15.3c2 .6 3.3 2.2 3.9 4.7" },
];

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function ativo(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Navegacao() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="menu" aria-label="Navegação principal">
      {ITENS.map((item) => (
        <Link key={item.href} href={item.href} className={ativo(pathname, item.href) ? "ativo" : ""}>
          {item.rotulo}
        </Link>
      ))}
      <Link href="/panico" style={{ color: "var(--vermelho)" }}>Caí num golpe</Link>
      <Link href="/login">Entrar</Link>
    </nav>
  );
}

export function BarraInferior() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="barra-inferior" aria-label="Navegação principal">
      {ITENS.map((item) => (
        <Link key={item.href} href={item.href} className={ativo(pathname, item.href) ? "ativo" : ""}>
          <Icone d={item.icone} />
          {item.rotulo}
        </Link>
      ))}
      <Link href="/panico" className={`panico ${ativo(pathname, "/panico") ? "ativo" : ""}`}>
        <Icone d="M12 8v5m0 3.5v.5M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        Socorro
      </Link>
    </nav>
  );
}

export function ControlesAcessibilidade() {
  const [escala, setEscala] = useState(1);
  const [contraste, setContraste] = useState(false);

  useEffect(() => {
    const salva = Number(localStorage.getItem("ca-escala") ?? "1");
    const contrasteSalvo = localStorage.getItem("ca-contraste") === "1";
    setEscala(Number.isFinite(salva) && salva > 0 ? salva : 1);
    setContraste(contrasteSalvo);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--escala-fonte", String(escala));
    localStorage.setItem("ca-escala", String(escala));
  }, [escala]);

  useEffect(() => {
    document.documentElement.classList.toggle("contraste-alto", contraste);
    localStorage.setItem("ca-contraste", contraste ? "1" : "0");
  }, [contraste]);

  return (
    <div className="acessibilidade" aria-label="Acessibilidade">
      <button type="button" onClick={() => setEscala((e) => Math.max(0.9, e - 0.15))} aria-label="Diminuir a letra">
        A-
      </button>
      <button type="button" onClick={() => setEscala((e) => Math.min(1.6, e + 0.15))} aria-label="Aumentar a letra">
        A+
      </button>
      <button type="button" onClick={() => setContraste((c) => !c)} aria-pressed={contraste} aria-label="Alternar contraste alto">
        ◐
      </button>
    </div>
  );
}
