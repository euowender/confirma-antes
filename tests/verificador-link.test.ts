import { describe, expect, it } from "vitest";
import {
  distanciaEdicao,
  dominioRegistravel,
  normalizarSusia,
  verificarLink,
} from "@/lib/dominio/verificador-link";

describe("distanciaEdicao", () => {
  it("zero para iguais", () => expect(distanciaEdicao("bb", "bb")).toBe(0));
  it("um para uma troca", () => expect(distanciaEdicao("bb", "bc")).toBe(1));
  it("grande para muito diferentes", () => expect(distanciaEdicao("bb", "santander")).toBeGreaterThan(2));
});

describe("normalizarSusia", () => {
  it("troca 0 por o e rn por m", () => {
    expect(normalizarSusia("nubarnk")).toBe("nubamk");
    expect(normalizarSusia("g0v")).toBe("gov");
  });
});

describe("dominioRegistravel", () => {
  it("domínio simples", () => expect(dominioRegistravel("www.bb.com.br")).toBe("bb.com.br"));
  it("subdomínio profundo", () =>
    expect(dominioRegistravel("bb.com.br.evil.com")).toBe("evil.com"));
  it("domínio .com", () => expect(dominioRegistravel("app.nubank.com.br")).toBe("nubank.com.br"));
});

describe("verificarLink", () => {
  it("reconhece domínio oficial do BB como baixo risco", () => {
    const r = verificarLink("https://www.bb.com.br");
    expect(r.nivel).toBe("baixo");
    expect(r.sinais.some((s) => s.codigo === "dominio_oficial")).toBe(true);
  });

  it("reconhece gov.br oficial", () => {
    const r = verificarLink("https://meu.inss.gov.br");
    expect(r.nivel).toBe("baixo");
  });

  it("detecta sósia com marca no domínio", () => {
    const r = verificarLink("https://bb-seguranca-online.com/desbloqueio");
    expect(r.pontuacao).toBeGreaterThanOrEqual(50);
    expect(r.sinais.some((s) => s.codigo === "dominio_sosia")).toBe(true);
    expect(r.sinais.some((s) => s.codigo === "dominio_novo")).toBe(true);
  });

  it("detecta subdomínio enganoso (marca no lugar errado)", () => {
    const r = verificarLink("https://bb.com.br.evil.com/login");
    expect(r.sinais.some((s) => s.codigo === "subdominio_enganoso")).toBe(true);
    expect(r.nivel).not.toBe("baixo");
  });

  it("detecta @ escondendo destino", () => {
    const r = verificarLink("https://bb.com.br@evil.com/entrar");
    expect(r.sinais.some((s) => s.codigo === "arroba_esconde_destino")).toBe(true);
  });

  it("detecta IP no lugar de domínio", () => {
    const r = verificarLink("http://185.220.10.4/login");
    expect(r.sinais.some((s) => s.codigo === "ip_no_lugar_de_dominio")).toBe(true);
    expect(r.sinais.some((s) => s.codigo === "sem_https")).toBe(true);
  });

  it("detecta punycode", () => {
    const r = verificarLink("https://xn--bb-2na.com.br");
    expect(r.sinais.some((s) => s.codigo === "punycode")).toBe(true);
  });

  it("detecta encurtador", () => {
    const r = verificarLink("https://bit.ly/3abcXYZ");
    expect(r.sinais.some((s) => s.codigo === "encurtador")).toBe(true);
  });

  it("detecta sósia por troca de letras (nubarnk)", () => {
    const r = verificarLink("https://nubarnk.com.br");
    expect(r.sinais.some((s) => s.codigo === "dominio_sosia")).toBe(true);
  });

  it("URL inválida vira alto risco com orientação", () => {
    const r = verificarLink("ht!tp://[invalido");
    expect(r.pontuacao).toBeGreaterThanOrEqual(50);
    expect(r.oQueFazer.length).toBeGreaterThan(0);
  });

  it("domínio desconhecido sem sinais fica em atenção, sem prometer segurança", () => {
    const r = verificarLink("https://padaria-do-bairro.com.br");
    expect(r.nivel).toBe("baixo");
    expect(r.sinais[0].explicacao).toContain("não garante");
  });

  it("aceita entrada sem https://", () => {
    const r = verificarLink("caixa-atualizacao.net");
    expect(r.sinais.some((s) => s.codigo === "dominio_sosia")).toBe(true);
  });

  it("pontuação nunca passa de 100", () => {
    const r = verificarLink("http://bb.com.br@xn--evil.top/desbloqueio");
    expect(r.pontuacao).toBeLessThanOrEqual(100);
  });
});
