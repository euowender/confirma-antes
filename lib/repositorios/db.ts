import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

// Conexão SQLite (better-sqlite3) com schema criado na inicialização.
// Em testes, DATABASE_PATH aponta para um arquivo temporário isolado.
// Tudo é local: nenhum dado sai desta máquina.

let db: Database.Database | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS familias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  criada_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('idoso','familiar','admin')),
  criado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  expira_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contatos_confianca (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  nome TEXT NOT NULL,
  relacao TEXT NOT NULL DEFAULT '',
  telefone TEXT NOT NULL,
  usuario_id INTEGER REFERENCES usuarios(id),
  ativo INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS regras_familia (
  familia_id INTEGER PRIMARY KEY REFERENCES familias(id),
  limite_confirmacao_centavos INTEGER NOT NULL DEFAULT 50000,
  pausa_segundos INTEGER NOT NULL DEFAULT 60,
  palavra_familia TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS historico_pix (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  valor_centavos INTEGER NOT NULL,
  recebedor_nome TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS verificacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('link','texto')),
  entrada_resumo TEXT NOT NULL,
  pontuacao INTEGER NOT NULL,
  nivel TEXT NOT NULL,
  sinais_json TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tentativas_pix (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  valor_centavos INTEGER NOT NULL,
  recebedor_nome TEXT NOT NULL,
  recebedor_novo INTEGER NOT NULL DEFAULT 1,
  conta_recente_dias INTEGER,
  relato_pressao INTEGER NOT NULL DEFAULT 0,
  pontuacao INTEGER NOT NULL,
  nivel TEXT NOT NULL,
  sinais_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('liberada','em_pausa','aguardando_confirmacao','confirmada','recusada','cancelada')),
  pausa_ate TEXT,
  checklist_json TEXT NOT NULL DEFAULT '{}',
  criada_em TEXT NOT NULL,
  decidida_em TEXT
);
CREATE INDEX IF NOT EXISTS idx_tentativas_familia ON tentativas_pix (familia_id, criada_em);
CREATE TABLE IF NOT EXISTS confirmacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  tentativa_id INTEGER NOT NULL REFERENCES tentativas_pix(id),
  contato_id INTEGER REFERENCES contatos_confianca(id),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','recusada')),
  motivo TEXT NOT NULL DEFAULT '',
  decidido_por INTEGER REFERENCES usuarios(id),
  criado_em TEXT NOT NULL,
  decidido_em TEXT
);
CREATE TABLE IF NOT EXISTS auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  ator_usuario_id INTEGER REFERENCES usuarios(id),
  ator_nome TEXT NOT NULL,
  acao TEXT NOT NULL,
  detalhes TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auditoria_familia ON auditoria (familia_id, criado_em);
CREATE TABLE IF NOT EXISTS notificacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  tipo TEXT NOT NULL,
  destino TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','enviada','falha')),
  tentativas INTEGER NOT NULL DEFAULT 0,
  proxima_tentativa_em TEXT,
  criada_em TEXT NOT NULL,
  enviada_em TEXT
);
CREATE TABLE IF NOT EXISTS panico_progresso (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  passo_id TEXT NOT NULL,
  concluido INTEGER NOT NULL DEFAULT 0,
  atualizado_em TEXT NOT NULL,
  UNIQUE (usuario_id, passo_id)
);
CREATE TABLE IF NOT EXISTS treino_respostas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id),
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  cenario_id TEXT NOT NULL,
  escolhas_json TEXT NOT NULL,
  pontos INTEGER NOT NULL,
  maximo INTEGER NOT NULL,
  criado_em TEXT NOT NULL
);
`;

export function caminhoBanco(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "confirma-antes.db");
}

export function obterBanco(): Database.Database {
  if (db) return db;
  const caminho = caminhoBanco();
  if (caminho !== ":memory:") {
    fs.mkdirSync(path.dirname(caminho), { recursive: true });
  }
  db = new Database(caminho);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}

export function executarTransacao<T>(fn: () => T): T {
  const banco = obterBanco();
  return banco.transaction(fn)();
}

/** Apenas para testes: fecha e esquece a conexão atual. */
export function fecharBancoParaTestes(): void {
  if (db) {
    db.close();
    db = null;
  }
}
