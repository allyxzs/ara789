import { test } from "node:test";
import assert from "node:assert/strict";
import { analisarProto, compararProtos, parseProto } from "../src/nucleo.ts";
import { PROTO_ANTES, PROTO_DEPOIS, relatorioDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("parse: pacote, mensagens, campos e os 4 streamings", () => {
  const p = parseProto(PROTO_ANTES);
  assert.equal(p.pacote, "loja.pedidos.v1");
  assert.equal(p.metodos.length, 4);
  assert.deepEqual(p.metodos.map((m) => m.streaming),
    ["unario", "server-streaming", "client-streaming", "bidirecional"]);
  const criar = p.mensagens.find((m) => m.nome === "CriarPedido");
  assert.equal(criar?.campos.length, 3);
  assert.equal(criar?.campos[1].repetido, true);
});

test("demo: número reutilizado quebra, reserved e adições são ok", () => {
  const r = relatorioDemo();
  assert.equal(r.compativel, false);
  const regras = r.achados.map((a) => a.regra);
  assert.ok(regras.includes("numero-reutilizado")); // Pedido.3 observacao→prioridade
  assert.ok(regras.includes("campo-removido-reservado")); // cupom
  assert.ok(regras.includes("campo-novo")); // canal
  assert.ok(regras.includes("rpc-novo")); // Cancelar
  assert.equal(r.metodos.length, 5);
});

test("mudança só aditiva é compatível", () => {
  const depois = PROTO_ANTES.replace("string cupom = 3;",
    "string cupom = 3;\n  string canal = 4;");
  const r = compararProtos(PROTO_ANTES, depois);
  assert.equal(r.compativel, true);
});

test("campo renumerado e rpc removido quebram", () => {
  const depois = PROTO_ANTES
    .replace("double total = 2;", "double total = 7;")
    .replace("  rpc Conversar(stream Mensagem) returns (stream Mensagem);\n", "");
  const r = compararProtos(PROTO_ANTES, depois);
  const regras = r.achados.map((a) => a.regra);
  assert.ok(regras.includes("campo-renumerado"));
  assert.ok(regras.includes("rpc-removido"));
  assert.equal(r.compativel, false);
});

test("remover sem reserved alerta; streaming mudado quebra", () => {
  const depois = PROTO_ANTES
    .replace("  string cupom = 3;\n", "")
    .replace("returns (stream StatusPedido)", "returns (StatusPedido)");
  const r = compararProtos(PROTO_ANTES, depois);
  const regras = r.achados.map((a) => a.regra);
  assert.ok(regras.includes("campo-removido-sem-reserva"));
  assert.ok(regras.includes("streaming-mudou"));
});

test("análise solo pega número duplicado e faixa reservada", () => {
  const r = analisarProto(`syntax="proto3"; package x;
    message M { string a = 1; int32 b = 1; string c = 19000; }`);
  const regras = r.achados.map((a) => a.regra);
  assert.ok(regras.includes("numero-duplicado"));
  assert.ok(regras.includes("numero-reservado-protobuf"));
});

test("demo e gráfico determinísticos", () => {
  assert.deepEqual(relatorioDemo(), relatorioDemo());
  assert.equal(graficoSVG(), graficoSVG());
  assert.ok(graficoSVG().includes("bidirecional"));
});
