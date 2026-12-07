import { jsonOk } from "@/lib/api-helpers";
import { obterBanco } from "@/lib/repositorios/db";

export async function GET() {
  try {
    obterBanco().prepare("SELECT 1").get();
    return jsonOk({ ok: true, servico: "confirma-antes", banco: "ok" });
  } catch {
    return jsonOk({ ok: false, servico: "confirma-antes", banco: "erro" }, 503);
  }
}
