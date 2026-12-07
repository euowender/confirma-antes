import { gerarHashSenha } from "@/lib/auth/senhas";
import { executarTransacao } from "@/lib/repositorios/db";
import {
  atualizarRegras,
  buscarUsuarioPorEmail,
  criarContato,
  criarFamilia,
  criarUsuario,
  registrarHistoricoPix,
} from "@/lib/repositorios/repositorios";

// Seed de demonstração: Família Exemplo (fictícia).
// Senha de demonstração (apenas ambiente local): "confirma123".

function main() {
  if (buscarUsuarioPorEmail("maria@familiaexemplo.teste")) {
    console.log("Seed já aplicado (maria@familiaexemplo.teste existe). Nada a fazer.");
    return;
  }
  executarTransacao(aplicarSeed);
  console.log("Seed aplicado: Família Exemplo pronta.");
}

function aplicarSeed() {
  const familia = criarFamilia("Família Exemplo");
  const senha = gerarHashSenha("confirma123");

  const maria = criarUsuario({
    familiaId: familia.id,
    nome: "Dona Maria (exemplo)",
    email: "maria@familiaexemplo.teste",
    senhaHash: senha,
    papel: "idoso",
  });
  const ana = criarUsuario({
    familiaId: familia.id,
    nome: "Ana Souza (exemplo)",
    email: "ana@familiaexemplo.teste",
    senhaHash: senha,
    papel: "familiar",
  });
  criarUsuario({
    familiaId: familia.id,
    nome: "Admin Exemplo",
    email: "admin@familiaexemplo.teste",
    senhaHash: senha,
    papel: "admin",
  });

  criarContato({
    familiaId: familia.id,
    nome: "Ana Souza (exemplo)",
    relacao: "filha",
    telefone: "(11) 90000-0001",
    usuarioId: ana.id,
  });
  criarContato({
    familiaId: familia.id,
    nome: "Carlos Souza (exemplo)",
    relacao: "filho",
    telefone: "(11) 90000-0002",
  });

  atualizarRegras(familia.id, {
    limiteConfirmacaoCentavos: 50000, // R$ 500
    pausaSegundos: 60,
    palavraFamilia: "bolinha",
  });

  // Histórico fictício: Pix pequenos e recorrentes (média ~R$ 150).
  const historico: [number, string][] = [
    [12000, "Mercado Bom Preço"],
    [18000, "Farmácia Saúde"],
    [15000, "Ana Souza (exemplo)"],
    [13500, "Mercado Bom Preço"],
    [16000, "Igreja Central"],
  ];
  for (const [valor, recebedor] of historico) {
    registrarHistoricoPix(familia.id, maria.id, valor, recebedor);
  }
}

main();
