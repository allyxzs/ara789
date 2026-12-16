import { relatorioDemo } from "./demo.ts";

// grafico.svg determinístico: métodos por tipo de streaming (demo).
export function graficoSVG(): string {
  const r = relatorioDemo();
  const linhas: [string, number, string][] = [
    ["unário", r.porStreaming.unario, "#c0392b"],
    ["server-streaming", r.porStreaming["server-streaming"], "#2471a3"],
    ["client-streaming", r.porStreaming["client-streaming"], "#229954"],
    ["bidirecional", r.porStreaming.bidirecional, "#b7950b"],
  ];
  const max = Math.max(1, ...linhas.map((l) => l[1]));
  const barras = linhas.map(([nome, n, cor], i) => {
    const y = 88 + i * 52;
    const w = Math.round((n / max) * 380);
    return `<text x="24" y="${y + 20}" font-family="monospace" font-size="15" fill="#2b2118">${nome}</text>` +
      `<rect x="230" y="${y}" width="${w}" height="28" rx="6" fill="${cor}"/>` +
      `<circle cx="${230 + w}" cy="${y + 14}" r="10" fill="#f7ead2" stroke="${cor}" stroke-width="4"/>` +
      `<text x="${248 + w}" y="${y + 20}" font-family="monospace" font-size="15" fill="#2b2118">${n}</text>`;
  }).join("\n");
  const altura = 110 + linhas.length * 52;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="${altura}" viewBox="0 0 820 ${altura}">
<rect width="820" height="${altura}" fill="#f7ead2"/>
<text x="24" y="40" font-family="Georgia,serif" font-size="26" fill="#2b2118">ARA 789 · gRPC Studio — métodos por streaming (demo)</text>
<text x="24" y="64" font-family="monospace" font-size="13" fill="#7a5c3e">${r.metodos.length} rpcs em ${r.servicos.join(", ")} · veredito: ${r.compativel ? "compatível" : "INCOMPATÍVEL"}</text>
${barras}
</svg>
`;
}
