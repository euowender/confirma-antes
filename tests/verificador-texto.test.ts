import { describe, expect, it } from "vitest";
import { verificarTexto } from "@/lib/dominio/verificador-texto";

describe("verificarTexto", () => {
  it("detecta falso funcionário com conta segura", () => {
    const r = verificarTexto(
      "Dona Maria, aqui é da central de segurança. Transfira agora para a conta segura e não conte para ninguém.",
    );
    expect(r.nivel).toBe("critico");
    expect(r.sinais.some((s) => s.codigo === "conta_segura")).toBe(true);
    expect(r.sinais.some((s) => s.codigo === "combinacao_perigosa")).toBe(true);
  });

  it("detecta pedido de código", () => {
    const r = verificarTexto("Para confirmar, me passa o código de verificação que chegou por SMS.");
    expect(r.sinais.some((s) => s.codigo === "pede_senha_codigo")).toBe(true);
    expect(r.pontuacao).toBeGreaterThanOrEqual(25);
  });

  it("detecta falso parente de número novo", () => {
    const r = verificarTexto("Mãe, troquei de número. Preciso de um Pix agora, depois te explico.");
    expect(r.sinais.some((s) => s.codigo === "numero_novo")).toBe(true);
    expect(r.nivel).not.toBe("baixo");
  });

  it("detecta falso suporte com AnyDesk", () => {
    const r = verificarTexto("Instale o AnyDesk para o suporte técnico verificar seu celular.");
    expect(r.sinais.some((s) => s.codigo === "falso_suporte")).toBe(true);
  });

  it("detecta prêmio falso", () => {
    const r = verificarTexto("Você ganhou um celular! Pague o frete para resgatar seu prêmio.");
    expect(r.sinais.some((s) => s.codigo === "premio_falso")).toBe(true);
  });

  it("detecta ameaça de bloqueio", () => {
    const r = verificarTexto("Sua conta será bloqueada hoje. Regularize imediatamente.");
    expect(r.sinais.some((s) => s.codigo === "ameaca_bloqueio")).toBe(true);
    expect(r.sinais.some((s) => s.codigo === "urgencia")).toBe(true);
  });

  it("mensagem comum fica em baixo risco", () => {
    const r = verificarTexto("Oi mãe, chego para o almoço de domingo ao meio-dia. Levo a sobremesa!");
    expect(r.nivel).toBe("baixo");
    expect(r.sinais[0].codigo).toBe("sem_sinais");
  });

  it("detecta link na mensagem", () => {
    const r = verificarTexto("Veja sua fatura em https://exemplo.com/fatura");
    expect(r.sinais.some((s) => s.codigo === "link_na_mensagem")).toBe(true);
  });

  it("pontuação limitada a 100", () => {
    const r = verificarTexto(
      "URGENTE: sua conta será bloqueada agora! Transfira para a conta segura, me passa o código de verificação, instale o AnyDesk e não conta para ninguém. Você ganhou um prêmio!",
    );
    expect(r.pontuacao).toBeLessThanOrEqual(100);
    expect(r.nivel).toBe("critico");
  });

  it("recomendação de alto risco manda parar", () => {
    const r = verificarTexto("Transfira agora para a conta segura e me passa o código.");
    expect(r.recomendacao.toLowerCase()).toContain("pare");
  });
});
