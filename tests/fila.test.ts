import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Fila de notificações: envio simulado, retry com espera e falha
// definitiva após esgotar as tentativas.

let processarNotificacoes: typeof import("@/lib/servicos/notificacoes").processarNotificacoes;
let enfileirar: typeof import("@/lib/repositorios/repositorios").enfileirarNotificacao;
let listar: typeof import("@/lib/repositorios/repositorios").listarNotificacoes;
let fecharBanco: () => void;
let familiaId = 0;

beforeAll(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "confirma-fila-"));
  process.env.DATABASE_PATH = path.join(dir, "teste.db");
  const db = await import("@/lib/repositorios/db");
  fecharBanco = db.fecharBancoParaTestes;
  const repos = await import("@/lib/repositorios/repositorios");
  enfileirar = repos.enfileirarNotificacao;
  listar = repos.listarNotificacoes;
  familiaId = repos.criarFamilia("Família Fila").id;
  processarNotificacoes = (await import("@/lib/servicos/notificacoes")).processarNotificacoes;
});

afterAll(() => fecharBanco());

describe("fila de notificações", () => {
  it("envia com o provedor local simulado", async () => {
    enfileirar(familiaId, "alerta", "(11) 90000-0001", "Teste de alerta");
    const resultado = await processarNotificacoes();
    expect(resultado.enviadas).toBe(1);
    expect(listar(familiaId)[0].status).toBe("enviada");
  });

  it("falha reagenda com espera e depois marca falha definitiva", async () => {
    enfileirar(familiaId, "alerta", "(11) 90000-0002", "Vai falhar");
    const provedorQuebrado = {
      async enviar() {
        return { entregue: false, detalhe: "sem rede" };
      },
    };
    const agora = new Date();
    let r = await processarNotificacoes(provedorQuebrado, agora);
    expect(r.reagendadas).toBe(1);

    // Avança o relógio além das esperas (1min, 5min, 15min)
    r = await processarNotificacoes(provedorQuebrado, new Date(agora.getTime() + 2 * 60_000));
    expect(r.reagendadas).toBe(1);
    r = await processarNotificacoes(provedorQuebrado, new Date(agora.getTime() + 10 * 60_000));
    expect(r.reagendadas).toBe(1);
    r = await processarNotificacoes(provedorQuebrado, new Date(agora.getTime() + 30 * 60_000));
    expect(r.falhas).toBe(1);
    const registro = listar(familiaId).find((n) => n.destino === "(11) 90000-0002");
    expect(registro?.status).toBe("falha");
    expect(registro?.tentativas).toBe(4);
  });

  it("não reprocessa notificações já enviadas", async () => {
    const resultado = await processarNotificacoes();
    expect(resultado.enviadas).toBe(0);
  });
});
