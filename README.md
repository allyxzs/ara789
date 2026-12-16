# ARA 789 · gRPC Studio

![demo](assets/demo.gif)

![logo](assets/logo.svg)

**Cliente e servidor conversando pelo fio da lata: o número de cada campo é o contrato — reutilizou, a conversa vira ruído.**

Ferramenta local e privada (TypeScript em Node 22+, só stdlib, zero dependências) para desenhar e testar serviços gRPC: parser de `.proto` (proto3), inventário de serviços/métodos com os quatro tipos de streaming e checagem de **compatibilidade entre versões** — número reutilizado, campo renumerado, tipo mudado, rpc removido, streaming alterado. Nada sai da sua máquina: o servidor escuta só em `127.0.0.1:7890`, sem rede externa, sem CDN, sem telemetria.

## O que faz

- **Parser de `.proto`** — `package`, `service`/`rpc` (unário, server-streaming, client-streaming, bidirecional), `message` com campos/números/`repeated`/`reserved` e `enum`.
- **Análise solo** — número duplicado, faixa reservada do protobuf (19000–19999), campo usando número `reserved`, tipo de rpc não definido.
- **Compatibilidade antes → depois** — o fio só conhece o número: reutilizar número, renumerar campo, mudar tipo ou assinatura/streaming de rpc é **quebra**; remover campo sem `reserved` é alerta; campo/rpc novo e remoção com reserva são seguros.

## Exemplo conferido (demo)

`./bin/ara789 demo` — pedidos v1 → v2 com uma quebra clássica:

```text
pacote: loja.pedidos.v1 · serviços: Pedidos · métodos: 5 · mensagens: 8
streaming: unário 2 · server 1 · client 1 · bidirecional 1
  rpc Pedidos.Criar(CriarPedido) → (Pedido) [unario]
  rpc Pedidos.Acompanhar(AcompanharPedido) → (StatusPedido) [server-streaming]
  rpc Pedidos.EnviarLote(CriarPedido) → (ResumoLote) [client-streaming]
  rpc Pedidos.Conversar(Mensagem) → (Mensagem) [bidirecional]
  rpc Pedidos.Cancelar(CancelarPedido) → (Pedido) [unario]
veredito: INCOMPATÍVEL: 1 quebra(s) de contrato no fio
[ok] campo-removido-reservado CriarPedido.cupom — campo cupom (3) removido e número reservado — do jeito certo
[ok] campo-novo CriarPedido.canal — campo novo canal (4, string) — clientes antigos ignoram
[quebra] numero-reutilizado Pedido.3 — número 3 era observacao (string) e virou prioridade (int32) — dados antigos serão lidos errado
[ok] rpc-novo Pedidos.Cancelar — rpc novo Cancelar (unario) — aditivo, seguro
```

![print da interface](assets/print.png)

![gráfico](assets/grafico.svg)

## Como rodar

Pré-requisitos: Node 22+ (type stripping nativo) — nenhuma dependência é instalada.

```sh
./bin/ara789 demo                          # compatibilidade v1→v2 determinística
./bin/ara789 analisar exemplo/compat.json  # {"antes":"...","depois":"..."}
./bin/ara789 analisar exemplo/pedidos.proto
./bin/ara789 grafico > assets/grafico.svg
./bin/ara789 serve                         # telefone de lata em http://127.0.0.1:7890/
./bin/ara789 --version
```

`analisar` sai com código 2 se houver quebra de contrato (útil em CI local). Com `make`: `make test`, `make demo`, `make check`, `make serve`.

## API local

| Rota | O que faz |
| --- | --- |
| `GET /` | duas latas ligadas por fio, etiqueta da quebra pendurada |
| `GET /api/health` | `{"ok":true,"agente":"ara789","porta":7890}` |
| `GET /api/demo` | protos antes/depois + relatório da demonstração |
| `POST /api/analisar` | `{"antes":"...","depois":"..."}` ou `{"proto":"..."}` → relatório |

## Testes

```sh
node --test tests/*.test.ts   # ou make check (testes + gráfico byte a byte + demo)
```

8 testes: parse com os 4 streamings, quebra da demo, mudança aditiva compatível, renumeração/rpc removido, remoção sem reserva, streaming mudado, número duplicado/faixa reservada, determinismo e as rotas HTTP.

## Privacidade

100% local e offline: sem contas, sem rede externa, sem telemetria. Seus `.proto` nunca saem da máquina.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
