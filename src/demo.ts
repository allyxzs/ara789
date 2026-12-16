import { compararProtos, type Relatorio } from "./nucleo.ts";

// Demo determinística (2026-12-16): pedidos v1 → v2 com uma quebra clássica
// (número reutilizado), uma remoção bem-feita e adições seguras.
export const PROTO_ANTES = `syntax = "proto3";
package loja.pedidos.v1;

service Pedidos {
  rpc Criar(CriarPedido) returns (Pedido);
  rpc Acompanhar(AcompanharPedido) returns (stream StatusPedido);
  rpc EnviarLote(stream CriarPedido) returns (ResumoLote);
  rpc Conversar(stream Mensagem) returns (stream Mensagem);
}

message CriarPedido {
  string cliente_id = 1;
  repeated Item itens = 2;
  string cupom = 3;
}

message Item {
  string sku = 1;
  int32 quantidade = 2;
}

message Pedido {
  string id = 1;
  double total = 2;
  string observacao = 3;
}

message AcompanharPedido { string id = 1; }
message StatusPedido { string id = 1; string status = 2; }
message ResumoLote { int32 criados = 1; }
message Mensagem { string texto = 1; }
`;

export const PROTO_DEPOIS = `syntax = "proto3";
package loja.pedidos.v1;

service Pedidos {
  rpc Criar(CriarPedido) returns (Pedido);
  rpc Acompanhar(AcompanharPedido) returns (stream StatusPedido);
  rpc EnviarLote(stream CriarPedido) returns (ResumoLote);
  rpc Conversar(stream Mensagem) returns (stream Mensagem);
  rpc Cancelar(CancelarPedido) returns (Pedido);
}

message CriarPedido {
  string cliente_id = 1;
  repeated Item itens = 2;
  reserved 3;
  string canal = 4;
}

message Item {
  string sku = 1;
  int32 quantidade = 2;
}

message Pedido {
  string id = 1;
  double total = 2;
  int32 prioridade = 3;
}

message AcompanharPedido { string id = 1; }
message CancelarPedido { string id = 1; string motivo = 2; }
message StatusPedido { string id = 1; string status = 2; }
message ResumoLote { int32 criados = 1; }
message Mensagem { string texto = 1; }
`;

export function relatorioDemo(): Relatorio {
  return compararProtos(PROTO_ANTES, PROTO_DEPOIS);
}
