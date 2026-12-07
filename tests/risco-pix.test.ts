import { describe, expect, it } from "vitest";
import { avaliarRiscoPix, checklistIndicaPerigo } from "@/lib/dominio/risco-pix";

const base = {
  valorCentavos: 15000,
  mediaHistoricaCentavos: 15000,
  recebedorNovo: false,
  contaRecenteDias: null,
  relatoPressao: false,
  horaDoDia: 14,
  limiteConfirmacaoCentavos: 50000,
};

describe("avaliarRiscoPix", () => {
  it("Pix comum para recebedor conhecido é baixo risco sem pausa", () => {
    const r = avaliarRiscoPix(base);
    expect(r.nivel).toBe("baixo");
    expect(r.pausaSegundos).toBe(0);
    expect(r.exigeConfirmacaoFamiliar).toBe(false);
  });

  it("valor 5x acima da média pesa 30", () => {
    const r = avaliarRiscoPix({ ...base, valorCentavos: 75000 });
    expect(r.sinais.some((s) => s.codigo === "valor_muito_acima")).toBe(true);
  });

  it("recebedor novo pesa 20", () => {
    const r = avaliarRiscoPix({ ...base, recebedorNovo: true });
    expect(r.pontuacao).toBe(20);
  });

  it("conta recente pesa 15", () => {
    const r = avaliarRiscoPix({ ...base, contaRecenteDias: 3 });
    expect(r.sinais.some((s) => s.codigo === "conta_recente")).toBe(true);
  });

  it("conta antiga não pesa", () => {
    const r = avaliarRiscoPix({ ...base, contaRecenteDias: 900 });
    expect(r.sinais.some((s) => s.codigo === "conta_recente")).toBe(false);
  });

  it("pressão relatada pesa 25", () => {
    const r = avaliarRiscoPix({ ...base, relatoPressao: true });
    expect(r.pontuacao).toBe(25);
    expect(r.nivel).toBe("medio");
    expect(r.pausaSegundos).toBe(30);
  });

  it("madrugada pesa 10", () => {
    const r = avaliarRiscoPix({ ...base, horaDoDia: 3 });
    expect(r.sinais.some((s) => s.codigo === "horario_madrugada")).toBe(true);
  });

  it("cenário de golpe completo vira crítico com pausa de 60s e confirmação", () => {
    const r = avaliarRiscoPix({
      valorCentavos: 480000,
      mediaHistoricaCentavos: 15000,
      recebedorNovo: true,
      contaRecenteDias: 2,
      relatoPressao: true,
      horaDoDia: 23,
      limiteConfirmacaoCentavos: 50000,
    });
    expect(r.nivel).toBe("critico");
    expect(r.pausaSegundos).toBe(60);
    expect(r.exigeConfirmacaoFamiliar).toBe(true);
    expect(r.checklist.length).toBe(5);
  });

  it("acima do limite exige confirmação mesmo com risco médio", () => {
    const r = avaliarRiscoPix({ ...base, valorCentavos: 60000 });
    expect(r.exigeConfirmacaoFamiliar).toBe(true);
  });

  it("pontuação limitada a 100", () => {
    const r = avaliarRiscoPix({
      valorCentavos: 9999999,
      mediaHistoricaCentavos: 100,
      recebedorNovo: true,
      contaRecenteDias: 0,
      relatoPressao: true,
      horaDoDia: 0,
      limiteConfirmacaoCentavos: 1,
    });
    expect(r.pontuacao).toBeLessThanOrEqual(100);
  });
});

describe("checklistIndicaPerigo", () => {
  it("ligação pedindo Pix é perigo", () => {
    expect(checklistIndicaPerigo({ ligacao_pedindo: true })).toBe(true);
  });
  it("promessa de devolução é perigo", () => {
    expect(checklistIndicaPerigo({ promessa_volta: true })).toBe(true);
  });
  it("não conhecer pessoalmente é perigo", () => {
    expect(checklistIndicaPerigo({ conhece_pessoalmente: false })).toBe(true);
  });
  it("nome que não confere é perigo", () => {
    expect(checklistIndicaPerigo({ nome_confere: false })).toBe(true);
  });
  it("respostas tranquilas não são perigo", () => {
    expect(
      checklistIndicaPerigo({
        conhece_pessoalmente: true,
        ligacao_pedindo: false,
        promessa_volta: false,
        nome_confere: true,
        confirmou_outro_canal: true,
      }),
    ).toBe(false);
  });
});
