import { z } from "zod";

// Validação de entradas das APIs (zod). Mensagens em linguagem simples.

export const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export const verificarLinkSchema = z.object({
  url: z.string().trim().min(3, "Cole o link completo para verificar.").max(2000),
});

export const verificarTextoSchema = z.object({
  texto: z.string().trim().min(5, "Cole a mensagem completa para verificar.").max(5000),
});

export const tentativaPixSchema = z.object({
  valorCentavos: z
    .number()
    .int("Valor inválido.")
    .positive("O valor precisa ser maior que zero.")
    .max(100_000_00, "Valor acima do limite desta simulação."),
  recebedorNome: z.string().trim().min(2, "Informe quem vai receber.").max(120),
  contaRecenteDias: z.number().int().min(0).max(3650).nullable().optional(),
  relatoPressao: z.boolean().optional().default(false),
});

export const checklistSchema = z.object({
  respostas: z.record(z.string(), z.boolean()),
});

export const decisaoConfirmacaoSchema = z.object({
  decisao: z.enum(["aprovada", "recusada"]),
  motivo: z.string().trim().max(500).optional().default(""),
});

export const contatoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome do contato.").max(120),
  relacao: z.string().trim().max(60).optional().default(""),
  telefone: z
    .string()
    .trim()
    .min(8, "Informe um telefone válido.")
    .max(20)
    .regex(/^[\d\s()+-]+$/, "Telefone com caracteres inválidos."),
});

export const regrasSchema = z.object({
  limiteConfirmacaoCentavos: z
    .number()
    .int()
    .min(0, "O limite não pode ser negativo.")
    .max(100_000_00)
    .optional(),
  pausaSegundos: z.number().int().min(0).max(600).optional(),
  palavraFamilia: z.string().trim().max(60).optional(),
});

export const passoPanicoSchema = z.object({
  passoId: z.string().min(1),
  concluido: z.boolean(),
});

export const treinoSchema = z.object({
  cenarioId: z.string().min(1),
  escolhas: z.array(z.string()).min(1).max(10),
});

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
