import { jsonOk } from "@/lib/api-helpers";
import { encerrarSessao } from "@/lib/auth/sessoes";

export async function POST(req: Request) {
  return jsonOk({ ok: true }, 200, { "Set-Cookie": encerrarSessao(req) });
}
