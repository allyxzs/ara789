import { test } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";
import { PROTO_ANTES } from "../src/demo.ts";

test("rotas health/demo/analisar/página", async (t) => {
  const srv = criarServidor();
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  t.after(() => srv.close());
  const addr = srv.address() as { port: number };
  const base = `http://127.0.0.1:${addr.port}`;

  const health = await (await fetch(`${base}/api/health`)).json() as any;
  assert.deepEqual(health, { ok: true, agente: "ara789", porta: 7890 });

  const demo = await (await fetch(`${base}/api/demo`)).json() as any;
  assert.equal(demo.relatorio.compativel, false);

  const post = await fetch(`${base}/api/analisar`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ proto: PROTO_ANTES }),
  });
  assert.equal(post.status, 200);
  assert.equal(((await post.json()) as any).metodos.length, 4);

  const ruim = await fetch(`${base}/api/analisar`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
  });
  assert.equal(ruim.status, 400);

  const pagina = await (await fetch(`${base}/`)).text();
  assert.ok(pagina.includes("telefone de lata") || pagina.includes("lata"));
  assert.equal((await fetch(`${base}/nada`)).status, 404);
});
