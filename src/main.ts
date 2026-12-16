import { readFileSync } from "node:fs";
import { analisarProto, compararProtos, resumoTexto } from "./nucleo.ts";
import { relatorioDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 789 — gRPC Studio (telefone de lata)
Serviços gRPC desenhados e testados localmente. Nada sai da máquina.

Uso:
  ara789 demo                       compatibilidade v1→v2 determinística
  ara789 analisar <arquivo.json>    {"antes":"...","depois":"..."} ou {"proto":"..."}
  ara789 analisar <arquivo.proto>   inventário de um .proto
  ara789 grafico                    SVG dos métodos por streaming (stdout)
  ara789 serve                      telefone de lata em http://127.0.0.1:${PORTA}
  ara789 --version | --help
`;

const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case undefined:
  case "--help":
  case "-h":
    process.stdout.write(USO);
    break;
  case "--version":
  case "-v":
    console.log("ara789", VERSAO);
    break;
  case "demo":
    process.stdout.write(resumoTexto(relatorioDemo()));
    break;
  case "grafico":
    process.stdout.write(graficoSVG());
    break;
  case "serve":
    servir();
    break;
  case "analisar": {
    const arquivo = resto.find((a) => !a.startsWith("--"));
    if (!arquivo) { console.error("informe o arquivo .json ou .proto"); process.exit(1); }
    const conteudo = readFileSync(arquivo, "utf8");
    let rel;
    if (arquivo.endsWith(".proto")) {
      rel = analisarProto(conteudo);
    } else {
      const dados = JSON.parse(conteudo) as { proto?: string; antes?: string; depois?: string };
      if (dados.antes && dados.depois) rel = compararProtos(dados.antes, dados.depois);
      else if (dados.proto) rel = analisarProto(dados.proto);
      else { console.error('JSON esperado: {"antes":"...","depois":"..."} ou {"proto":"..."}'); process.exit(1); }
    }
    if (resto.includes("--json")) console.log(JSON.stringify(rel, null, 2));
    else process.stdout.write(resumoTexto(rel));
    if (rel.compativel === false || rel.achados.some((a) => a.severidade === "quebra")) process.exit(2);
    break;
  }
  default:
    console.error("comando desconhecido:", comando);
    process.stdout.write(USO);
    process.exit(1);
}
