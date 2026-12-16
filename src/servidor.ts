import { createServer, type Server } from "node:http";
import { analisarProto, compararProtos } from "./nucleo.ts";
import { PROTO_ANTES, PROTO_DEPOIS, relatorioDemo } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";

export const PORTA = 7890;

function json(res: import("node:http").ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(valor, null, 2));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(paginaHTML());
    } else if (url.pathname === "/api/health") {
      json(res, 200, { ok: true, agente: "ara789", porta: PORTA });
    } else if (url.pathname === "/api/demo") {
      json(res, 200, { antes: PROTO_ANTES, depois: PROTO_DEPOIS, relatorio: relatorioDemo() });
    } else if (url.pathname === "/api/analisar" && req.method === "POST") {
      let corpo = "";
      req.on("data", (c) => { corpo += c; if (corpo.length > 2_000_000) req.destroy(); });
      req.on("end", () => {
        try {
          const dados = JSON.parse(corpo) as { proto?: string; antes?: string; depois?: string };
          if (dados.antes && dados.depois) json(res, 200, compararProtos(dados.antes, dados.depois));
          else if (dados.proto) json(res, 200, analisarProto(dados.proto));
          else json(res, 400, { erro: 'envie {"antes":"...","depois":"..."} ou {"proto":"..."}' });
        } catch {
          json(res, 400, { erro: "JSON inválido" });
        }
      });
    } else if (["/", "/api/health", "/api/demo", "/api/analisar"].includes(url.pathname)) {
      json(res, 405, { erro: "método não permitido nesta rota" });
    } else {
      json(res, 404, { erro: "rota não encontrada" });
    }
  });
}

export function servir(): void {
  criarServidor().listen(PORTA, "127.0.0.1", () =>
    console.log(`ARA 789 gRPC Studio em http://127.0.0.1:${PORTA} (só localhost)`));
}
