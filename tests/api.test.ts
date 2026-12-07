import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Integração: sobe as rotas reais contra um SQLite temporário.
// Cobre login, RBAC, isolamento entre famílias, fluxo de Pix com
// pausa/confirmação, pânico, treino e verificações.

let loginPOST: (req: Request) => Promise<Response>;
let verificarPOST: (req: Request) => Promise<Response>;
let pixPOST: (req: Request) => Promise<Response>;
let concluirPausaPOST: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>;
let cancelarPOST: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>;
let confirmacoesGET: (req: Request) => Promise<Response>;
let decidirPOST: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>;
let contatosPOST: (req: Request) => Promise<Response>;
let regrasPUT: (req: Request) => Promise<Response>;
let panicoGET: (req: Request) => Promise<Response>;
let panicoPOST: (req: Request) => Promise<Response>;
let treinoPOST: (req: Request) => Promise<Response>;
let painelGET: (req: Request) => Promise<Response>;
let fecharBanco: () => void;

const SENHA = "teste123";

function req(caminho: string, corpo?: unknown, cookie?: string): Request {
  return new Request(`http://teste.local${caminho}`, {
    method: corpo === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

async function entrar(email: string): Promise<string> {
  const resposta = await loginPOST(req("/api/auth/login", { email, senha: SENHA }));
  expect(resposta.status).toBe(200);
  const cookie = resposta.headers.get("set-cookie") ?? "";
  return cookie.split(";")[0];
}

let envelhecerTentativa: (id: number) => void;

let cookieMaria = "";
let cookieAna = "";
let cookieOutraFamilia = "";

beforeAll(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "confirma-antes-"));
  process.env.DATABASE_PATH = path.join(dir, "teste.db");

  const db = await import("@/lib/repositorios/db");
  fecharBanco = db.fecharBancoParaTestes;
  const repos = await import("@/lib/repositorios/repositorios");
  const { gerarHashSenha } = await import("@/lib/auth/senhas");

  // Família A
  const familiaA = repos.criarFamilia("Família A");
  const maria = repos.criarUsuario({
    familiaId: familiaA.id,
    nome: "Maria",
    email: "maria@a.teste",
    senhaHash: gerarHashSenha(SENHA),
    papel: "idoso",
  });
  const ana = repos.criarUsuario({
    familiaId: familiaA.id,
    nome: "Ana",
    email: "ana@a.teste",
    senhaHash: gerarHashSenha(SENHA),
    papel: "familiar",
  });
  repos.criarContato({
    familiaId: familiaA.id,
    nome: "Ana",
    relacao: "filha",
    telefone: "(11) 90000-0001",
    usuarioId: ana.id,
  });
  repos.atualizarRegras(familiaA.id, { limiteConfirmacaoCentavos: 50000, pausaSegundos: 0 });
  repos.registrarHistoricoPix(familiaA.id, maria.id, 15000, "Mercado");
  repos.registrarHistoricoPix(familiaA.id, maria.id, 15000, "Mercado");

  // Família B (isolamento)
  const familiaB = repos.criarFamilia("Família B");
  repos.criarUsuario({
    familiaId: familiaB.id,
    nome: "Bruno",
    email: "bruno@b.teste",
    senhaHash: gerarHashSenha(SENHA),
    papel: "familiar",
  });

  loginPOST = (await import("@/app/api/auth/login/route")).POST;
  verificarPOST = (await import("@/app/api/verificar/route")).POST;
  pixPOST = (await import("@/app/api/pix/route")).POST;
  concluirPausaPOST = (await import("@/app/api/pix/[id]/concluir-pausa/route")).POST;
  cancelarPOST = (await import("@/app/api/pix/[id]/cancelar/route")).POST;
  confirmacoesGET = (await import("@/app/api/confirmacoes/route")).GET;
  decidirPOST = (await import("@/app/api/confirmacoes/[id]/decidir/route")).POST;
  contatosPOST = (await import("@/app/api/contatos/route")).POST;
  regrasPUT = (await import("@/app/api/regras/route")).PUT;
  panicoGET = (await import("@/app/api/panico/route")).GET;
  panicoPOST = (await import("@/app/api/panico/route")).POST;
  treinoPOST = (await import("@/app/api/treino/route")).POST;
  painelGET = (await import("@/app/api/painel/route")).GET;

  envelhecerTentativa = (id: number) => {
    // Simula a passagem do tempo: a pausa (pausa_ate) já venceu.
    db.obterBanco()
      .prepare("UPDATE tentativas_pix SET pausa_ate = ? WHERE id = ?")
      .run(new Date(Date.now() - 60_000).toISOString(), id);
  };

  cookieMaria = await entrar("maria@a.teste");
  cookieAna = await entrar("ana@a.teste");
  cookieOutraFamilia = await entrar("bruno@b.teste");
});

afterAll(() => {
  fecharBanco();
});

describe("autenticação e RBAC", () => {
  it("login com senha errada é recusado", async () => {
    const resposta = await loginPOST(req("/api/auth/login", { email: "maria@a.teste", senha: "errada" }));
    expect(resposta.status).toBe(401);
  });

  it("sem login, painel é recusado", async () => {
    const resposta = await painelGET(req("/api/painel"));
    expect(resposta.status).toBe(401);
  });

  it("idoso não pode gerenciar contatos", async () => {
    const resposta = await contatosPOST(
      req("/api/contatos", { nome: "X", relacao: "vizinho", telefone: "(11) 90000-9999" }, cookieMaria),
    );
    expect(resposta.status).toBe(403);
  });

  it("idoso não pode alterar regras", async () => {
    const resposta = await regrasPUT(req("/api/regras", { limiteConfirmacaoCentavos: 1 }, cookieMaria));
    expect(resposta.status).toBe(403);
  });

  it("familiar pode adicionar contato", async () => {
    const resposta = await contatosPOST(
      req("/api/contatos", { nome: "Carlos", relacao: "filho", telefone: "(11) 90000-0002" }, cookieAna),
    );
    expect(resposta.status).toBe(201);
  });

  it("idoso não lista confirmações pendentes", async () => {
    const resposta = await confirmacoesGET(req("/api/confirmacoes", undefined, cookieMaria));
    expect(resposta.status).toBe(403);
  });
});

describe("verificações", () => {
  it("verifica texto de golpe e registra", async () => {
    const resposta = await verificarPOST(
      req(
        "/api/verificar",
        { tipo: "texto", texto: "Transfira agora para a conta segura e me passa o código de verificação." },
        cookieMaria,
      ),
    );
    expect(resposta.status).toBe(200);
    const dados = await resposta.json();
    expect(dados.resultado.nivel).toBe("critico");
  });

  it("verifica link falso", async () => {
    const resposta = await verificarPOST(
      req("/api/verificar", { tipo: "link", url: "https://bb-seguranca-online.com" }, cookieMaria),
    );
    const dados = await resposta.json();
    expect(dados.resultado.pontuacao).toBeGreaterThanOrEqual(50);
  });

  it("entrada inválida retorna 422", async () => {
    const resposta = await verificarPOST(req("/api/verificar", { tipo: "texto", texto: "oi" }, cookieMaria));
    expect(resposta.status).toBe(422);
  });
});

describe("fluxo de Pix com pausa e confirmação", () => {
  it("Pix comum é liberado direto", async () => {
    const resposta = await pixPOST(
      req("/api/pix", { valorCentavos: 12000, recebedorNome: "Mercado" }, cookieMaria),
    );
    expect(resposta.status).toBe(201);
    const dados = await resposta.json();
    expect(dados.tentativa.status).toBe("liberada");
  });

  it("Pix de golpe entra em pausa, checklist perigoso recusa", async () => {
    const resposta = await pixPOST(
      req(
        "/api/pix",
        { valorCentavos: 480000, recebedorNome: "Desconhecido", contaRecenteDias: 2, relatoPressao: true },
        cookieMaria,
      ),
    );
    const dados = await resposta.json();
    expect(dados.tentativa.status).toBe("em_pausa");
    expect(dados.risco.nivel).toBe("critico");

    envelhecerTentativa(dados.tentativa.id);
    const conclusao = await concluirPausaPOST(
      req(`/api/pix/${dados.tentativa.id}/concluir-pausa`, {
        respostas: { ligacao_pedindo: true, conhece_pessoalmente: false },
      }, cookieMaria),
      { params: Promise.resolve({ id: String(dados.tentativa.id) }) },
    );
    const conclusaoDados = await conclusao.json();
    expect(conclusaoDados.tentativa.status).toBe("recusada");
  });

  it("Pix acima do limite pede confirmação e familiar recusa", async () => {
    const resposta = await pixPOST(
      req("/api/pix", { valorCentavos: 60000, recebedorNome: "Mercado" }, cookieMaria),
    );
    const dados = await resposta.json();
    // risco médio (valor 4x) → pausa; pausa configurada 0s no seed de teste
    expect(["em_pausa", "aguardando_confirmacao"]).toContain(dados.tentativa.status);

    let tentativa = dados.tentativa;
    if (tentativa.status === "em_pausa") {
      envelhecerTentativa(tentativa.id);
      const conclusao = await concluirPausaPOST(
        req(`/api/pix/${tentativa.id}/concluir-pausa`, {
          respostas: {
            conhece_pessoalmente: true,
            ligacao_pedindo: false,
            promessa_volta: false,
            nome_confere: true,
            confirmou_outro_canal: true,
          },
        }, cookieMaria),
        { params: Promise.resolve({ id: String(tentativa.id) }) },
      );
      tentativa = (await conclusao.json()).tentativa;
    }
    expect(tentativa.status).toBe("aguardando_confirmacao");

    const pendentes = await confirmacoesGET(req("/api/confirmacoes", undefined, cookieAna));
    const pendentesDados = await pendentes.json();
    expect(pendentesDados.pendentes.length).toBeGreaterThan(0);
    const confirmacaoId = pendentesDados.pendentes[0].confirmacao.id;

    const decisao = await decidirPOST(
      req(`/api/confirmacoes/${confirmacaoId}/decidir`, { decisao: "recusada", motivo: "liguei e era golpe" }, cookieAna),
      { params: Promise.resolve({ id: String(confirmacaoId) }) },
    );
    const decisaoDados = await decisao.json();
    expect(decisaoDados.tentativa.status).toBe("recusada");
  });

  it("idoso não pode decidir a própria confirmação", async () => {
    const resposta = await pixPOST(
      req("/api/pix", { valorCentavos: 70000, recebedorNome: "Mercado" }, cookieMaria),
    );
    const dados = await resposta.json();
    let tentativa = dados.tentativa;
    if (tentativa.status === "em_pausa") {
      envelhecerTentativa(tentativa.id);
      const conclusao = await concluirPausaPOST(
        req(`/api/pix/${tentativa.id}/concluir-pausa`, {
          respostas: { conhece_pessoalmente: true, nome_confere: true },
        }, cookieMaria),
        { params: Promise.resolve({ id: String(tentativa.id) }) },
      );
      tentativa = (await conclusao.json()).tentativa;
    }
    const pendentes = await confirmacoesGET(req("/api/confirmacoes", undefined, cookieAna));
    const confirmacaoId = (await pendentes.json()).pendentes[0].confirmacao.id;
    const decisao = await decidirPOST(
      req(`/api/confirmacoes/${confirmacaoId}/decidir`, { decisao: "aprovada" }, cookieMaria),
      { params: Promise.resolve({ id: String(confirmacaoId) }) },
    );
    expect(decisao.status).toBe(403);
  });

  it("cancelar encerra a tentativa", async () => {
    const resposta = await pixPOST(
      req("/api/pix", { valorCentavos: 90000, recebedorNome: "Desconhecido", relatoPressao: true }, cookieMaria),
    );
    const dados = await resposta.json();
    const cancelamento = await cancelarPOST(
      req(`/api/pix/${dados.tentativa.id}/cancelar`, {}, cookieMaria),
      { params: Promise.resolve({ id: String(dados.tentativa.id) }) },
    );
    expect((await cancelamento.json()).tentativa.status).toBe("cancelada");
  });

  it("valor inválido retorna 422", async () => {
    const resposta = await pixPOST(
      req("/api/pix", { valorCentavos: -5, recebedorNome: "X" }, cookieMaria),
    );
    expect(resposta.status).toBe(422);
  });
});

describe("isolamento entre famílias", () => {
  it("família B não vê tentativas da família A", async () => {
    const resposta = await painelGET(req("/api/painel", undefined, cookieOutraFamilia));
    const dados = await resposta.json();
    expect(dados.tentativas.length).toBe(0);
    expect(dados.contatos.length).toBe(0);
  });

  it("família B não decide confirmação da família A", async () => {
    const pendentes = await confirmacoesGET(req("/api/confirmacoes", undefined, cookieAna));
    const lista = (await pendentes.json()).pendentes;
    if (lista.length === 0) return; // sem pendente, nada a decidir
    const decisao = await decidirPOST(
      req(`/api/confirmacoes/${lista[0].confirmacao.id}/decidir`, { decisao: "aprovada" }, cookieOutraFamilia),
      { params: Promise.resolve({ id: String(lista[0].confirmacao.id) }) },
    );
    expect(decisao.status).toBe(404);
  });

  it("família B não cancela tentativa da família A", async () => {
    const painel = await painelGET(req("/api/painel", undefined, cookieAna));
    const tentativa = (await painel.json()).tentativas[0];
    const cancelamento = await cancelarPOST(
      req(`/api/pix/${tentativa.id}/cancelar`, {}, cookieOutraFamilia),
      { params: Promise.resolve({ id: String(tentativa.id) }) },
    );
    expect(cancelamento.status).toBe(404);
  });
});

describe("pânico e treino", () => {
  it("pânico lista passos e telefones", async () => {
    const resposta = await panicoGET(req("/api/panico", undefined, cookieMaria));
    const dados = await resposta.json();
    expect(dados.passos.length).toBeGreaterThanOrEqual(5);
    expect(dados.bancos.length).toBeGreaterThanOrEqual(8);
  });

  it("progresso do pânico persiste", async () => {
    await panicoPOST(req("/api/panico", { passoId: "ligar_banco", concluido: true }, cookieMaria));
    const resposta = await panicoGET(req("/api/panico", undefined, cookieMaria));
    const dados = await resposta.json();
    expect(dados.progresso["ligar_banco"]).toBe(true);
  });

  it("passo de pânico inválido retorna 422", async () => {
    const resposta = await panicoPOST(
      req("/api/panico", { passoId: "nao-existe", concluido: true }, cookieMaria),
    );
    expect(resposta.status).toBe(422);
  });

  it("treino pontua e registra", async () => {
    const resposta = await treinoPOST(
      req("/api/treino", { cenarioId: "falso-funcionario", escolhas: ["desligar_ligar_cartao", "desligar"] }, cookieMaria),
    );
    const dados = await resposta.json();
    expect(dados.resultado.pontos).toBe(20);
    expect(dados.resumo.totalCenarios).toBeGreaterThanOrEqual(1);
  });

  it("auditoria registra as ações da família", async () => {
    const resposta = await painelGET(req("/api/painel", undefined, cookieAna));
    const dados = await resposta.json();
    const acoes = dados.auditoria.map((a: { acao: string }) => a.acao);
    expect(acoes).toContain("pix.tentativa_criada");
    expect(acoes).toContain("treino.concluido");
  });
});
