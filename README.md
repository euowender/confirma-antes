# ConfirmaAntes

Proteção familiar contra golpes bancários e de Pix, pensada para idosos e pessoas leigas: um verificador de links e mensagens, uma pausa de segurança antes do Pix, confirmação por um familiar de confiança, um roteiro de emergência para quem já caiu no golpe e um treino interativo com os golpes mais comuns.

> **Projeto de portfólio.** Roda 100% localmente, com dados fictícios de demonstração. Não há deploy público, nenhuma integração real com bancos e nenhum envio real de mensagens.

## O que é — e o que não é

**É** uma camada de proteção *antes* do dinheiro sair: ela analisa, pausa, pergunta e envolve a família. A ideia central é que golpe contra idoso depende de pressa e isolamento — então o sistema impõe pausa e companhia.

**Não é** um banco, não movimenta dinheiro, não substitui o aplicativo do banco nem os canais oficiais. Nenhum software externo consegue bloquear uma transferência dentro do app do banco (ver [Limitações reais](#limitações-reais)). Não promete proteção absoluta: reduz risco, não elimina.

## Funcionalidades

### 1. Verificador de link e mensagem
- **Link**: compara o domínio com a lista curada de domínios oficiais de 10 bancos/instituições brasileiros; detecta domínio sósia (distância de edição + trocas clássicas como `rn→m`, `0→o`), marca do banco no subdomínio errado (`bb.com.br.site-falso.com`), `@` escondendo o destino, IP no lugar de domínio, punycode (`xn--`), encurtadores, ausência de HTTPS, palavras-isca e domínio recém-criado. Pontuação de risco de 0 a 100 com explicação em linguagem simples e orientação do que fazer. A análise é sobre o endereço — o site suspeito **nunca é acessado**.
- **Mensagem**: reconhece padrões de golpe em pt-BR (urgência, "conta segura", pedido de senha/código, ameaça de bloqueio, falso suporte com acesso remoto, prêmio falso, parente de número novo, pedido de segredo), com bônus para combinações perigosas (urgência + conta segura, por exemplo).

### 2. Pausa de segurança do Pix (simulador de transferência)
Motor de risco com regras ponderadas: valor comparado à média histórica do usuário, recebedor novo, conta recente, horário de madrugada, relato de pressão/ligação e valor acima do limite da família. O resultado define a pausa obrigatória — **0s, 30s ou 60s** — aplicada **no servidor** (tentar concluir antes da hora retorna `409`). Depois da pausa, um checklist de 5 perguntas ("Alguém ligou pedindo esse Pix?", "Você conhece essa pessoa pessoalmente?"...) pode recusar a tentativa na hora. Toda decisão fica registrada.

### 3. Modo família
- Contatos de confiança e regras por família (limite que exige confirmação, pausa mínima, palavra da família).
- Pix acima do limite (ou de risco crítico) pede **confirmação de um familiar**, que aprova ou recusa com motivo.
- **Trilha de auditoria completa**: quem fez o quê, quando, com qual resultado.
- Alertas à família por uma **fila de notificações com retry** (esperas de 1, 5 e 15 minutos; falha definitiva registrada). O provedor de envio é local e simulado — a interface está pronta para um provedor real (ex.: WhatsApp Cloud API).

### 4. Botão de pânico — "Caí num golpe"
Roteiro guiado em 6 passos com progresso persistente: ligar ao banco, pedir o **MED do Pix**, guardar provas, boletim de ocorrência, trocar senhas e avisar a família. Inclui telefones oficiais curados dos principais bancos.

### 5. Treino antigolpe
7 cenários interativos (falso funcionário, Pix errado, link falso, falso suporte, prêmio falso, parente no WhatsApp e falsa atualização cadastral), cada um com escolhas, feedback educativo imediato, pontuação e lição final.

### 6. Painel da família
Alertas, tentativas bloqueadas, confirmações pendentes, regras, fila de notificações e histórico de auditoria — com **RBAC** (idoso, familiar, admin) e **isolamento por família**: uma família nunca vê nem decide dados de outra (coberto por testes).

### Acessibilidade
Fonte grande configurável (A−/A+), modo de alto contraste, alvos de toque de no mínimo 52px, linguagem simples em todas as explicações, navegação inferior com botão de emergência sempre visível e suporte a modo escuro.

## Como rodar

Requisitos: Node.js 20+.

```bash
npm install
npm run seed     # cria a Família Exemplo (fictícia)
npm run dev      # http://localhost:3000
```

Contas de demonstração (senha `confirma123` — apenas ambiente local):

| E-mail | Papel |
|---|---|
| `maria@familiaexemplo.teste` | idoso |
| `ana@familiaexemplo.teste` | familiar |
| `admin@familiaexemplo.teste` | admin |

Com Docker:

```bash
docker compose up --build   # http://localhost:3000, com healthcheck em /api/health
```

Testes e build:

```bash
npm test            # 80 testes
npm run typecheck
npm run build
```

## Arquitetura

```
app/                  Páginas (Next.js App Router) e rotas de API
lib/dominio/          Regras puras: verificadores, motor de risco, cenários, pânico, bancos
lib/servicos/         Fluxos: Pix com pausa/confirmação, fila de notificações
lib/repositorios/     SQLite (better-sqlite3), tudo filtrado por familia_id
lib/auth/             Senhas com scrypt, sessões por cookie
lib/integracoes/      Interfaces + implementações locais simuladas (idade de domínio, mensagens)
tests/                Vitest: domínio, API/RBAC/isolamento, fila
```

Decisões principais:

- **Domínio puro e testável**: verificadores e motor de risco não tocam banco nem rede; recebem dados e devolvem pontuação + sinais explicáveis.
- **Pausa no servidor**: `pausa_ate` é gravado na criação da tentativa; o cliente só mostra a contagem regressiva. Fechar o app não fura a pausa.
- **Isolamento por construção**: toda consulta de repositório recebe `familia_id`; os testes de isolamento tentam ler, cancelar e decidir dados de outra família e esperam `404`.
- **Integrações como interface**: idade de domínio e envio de mensagens têm implementações locais simuladas e documentadas; trocar por provedores reais não muda o domínio.
- **Segurança**: senhas com scrypt + salt, sessões com token aleatório, validação com zod em todas as rotas, SQL parametrizado e headers de segurança (`X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Dados e LGPD

O projeto guarda o mínimo para funcionar: nome, e-mail, contatos de confiança, histórico de tentativas e auditoria — tudo local, em SQLite, sem terceiros. Verificações registram apenas um resumo truncado da entrada (até 200 caracteres, nunca o texto completo colado). Em um produto real seriam necessários: base legal e consentimento explícito do idoso e dos familiares, política de retenção e exclusão, criptografia em repouso, registro de operações de tratamento e canal do titular. Nada disso está implementado aqui — é um portfólio local, e o README diz isso para não fingir o contrário.

## Limitações reais

- **Não bloqueia dentro do app do banco.** Um app externo não intercepta o Pix no aplicativo bancário. A proteção real exigiria parceria com bancos (ex.: limites e confirmações dentro do próprio app, Open Finance) ou um app móvel com permissões de acessibilidade — o Android permite sobreposição com consentimento; o iOS é bem mais restrito. Aqui, o fluxo é um **simulador** que demonstra a lógica de proteção.
- **O verificador é heurístico.** Ele reconhece sinais conhecidos; um golpe novo pode passar, e um site legítimo pode ser sinalizado. Por isso a interface nunca diz "é seguro" — diz "nenhum sinal conhecido".
- **Telefones e domínios mudam.** A lista foi conferida em fontes públicas (sites oficiais dos bancos e Banco Central) em **07/12/2026**; confira sempre o número atrás do cartão ou no aplicativo oficial.
- **Sem envio real de alertas.** A fila funciona, mas o provedor é simulado; WhatsApp/SMS reais exigiriam contas, templates aprovados e custos.
- **Autenticação simples.** Sessões locais são suficientes para a demonstração; produção pediria MFA, recuperação de conta e proteção antifraude no login.

## Roadmap (se virasse produto)

1. App móvel (Android primeiro) com verificação de links recebidos e atalho de emergência.
2. Provedores reais: idade/reputação de domínio, WhatsApp Cloud API para alertas, lista de domínios atualizada por fonte oficial.
3. Confirmação reforçada: palavra da família com desafio por voz, aprovação com biometria do familiar.
4. Parceria bancária: limites e pausa dentro do app do banco, via Open Finance.
5. LGPD completa, auditoria externa de segurança e testes com usuários idosos reais.

## Nome

"ConfirmaAntes" passou por checagem de colisão em 07/12/2026 (busca web e GitHub): aparece apenas como slogan educativo, sem produto no segmento de proteção antifraude. A consulta direta à base do INPI ficou pendente e deve ser feita antes de qualquer uso comercial. O nome original cogitado, "Escudo da Família", foi descartado por colisão forte no mesmo segmento.

## Licença

MIT — ver [LICENSE](LICENSE).
