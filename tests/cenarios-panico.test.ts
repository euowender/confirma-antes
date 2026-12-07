import { describe, expect, it } from "vitest";
import { CENARIOS, buscarCenario, pontuarCenario } from "@/lib/dominio/cenarios";
import { PASSOS_PANICO } from "@/lib/dominio/panico";
import { BANCOS_OFICIAIS } from "@/lib/dominio/bancos";

describe("cenários de treino", () => {
  it("tem pelo menos 6 cenários", () => {
    expect(CENARIOS.length).toBeGreaterThanOrEqual(6);
  });

  it("cobre os temas obrigatórios", () => {
    const temas = CENARIOS.map((c) => c.tema.toLowerCase()).join(" ");
    expect(temas).toContain("funcionário");
    expect(temas).toContain("pix errado");
    expect(temas).toContain("link falso");
    expect(temas).toContain("suporte");
    expect(temas).toContain("prêmio");
    expect(temas).toContain("parente");
  });

  it("todo cenário tem escolha segura e lição final", () => {
    for (const cenario of CENARIOS) {
      expect(cenario.licaoFinal.length).toBeGreaterThan(10);
      for (const passo of cenario.passos) {
        expect(passo.escolhas.some((e) => e.segura)).toBe(true);
        expect(passo.escolhas.every((e) => e.feedback.length > 10)).toBe(true);
      }
    }
  });

  it("pontua escolhas seguras", () => {
    const cenario = buscarCenario("falso-funcionario")!;
    const seguras = cenario.passos.map((p) => p.escolhas.find((e) => e.segura)!.id);
    const r = pontuarCenario(cenario, seguras);
    expect(r.pontos).toBe(r.maximo);
  });

  it("pontua zero para escolhas inseguras", () => {
    const cenario = buscarCenario("parente-whatsapp")!;
    const inseguras = cenario.passos.map((p) => p.escolhas.find((e) => !e.segura)!.id);
    const r = pontuarCenario(cenario, inseguras);
    expect(r.pontos).toBe(0);
  });

  it("cenário inexistente retorna null", () => {
    expect(buscarCenario("nao-existe")).toBeNull();
  });
});

describe("roteiro de pânico", () => {
  it("começa ligando para o banco e inclui MED e boletim", () => {
    expect(PASSOS_PANICO[0].id).toBe("ligar_banco");
    expect(PASSOS_PANICO.some((p) => p.id === "med_pix")).toBe(true);
    expect(PASSOS_PANICO.some((p) => p.id === "boletim_ocorrencia")).toBe(true);
  });

  it("todo passo tem ação imediata", () => {
    for (const passo of PASSOS_PANICO) {
      expect(passo.acaoImediata.length).toBeGreaterThan(5);
    }
  });
});

describe("bancos oficiais", () => {
  it("lista os principais bancos com telefone", () => {
    expect(BANCOS_OFICIAIS.length).toBeGreaterThanOrEqual(8);
    for (const banco of BANCOS_OFICIAIS) {
      expect(banco.telefone.length).toBeGreaterThan(2);
      expect(banco.dominios.length).toBeGreaterThan(0);
    }
  });
});
