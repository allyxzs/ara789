// Núcleo gRPC: parser de .proto (proto3), inventário de serviços/métodos
// com tipo de streaming e checagem de compatibilidade entre duas versões
// (número de campo é o contrato no fio — reutilizar quebra clientes).

export interface CampoProto { nome: string; tipo: string; numero: number; repetido: boolean }
export interface Mensagem { nome: string; campos: CampoProto[]; reservados: number[] }
export type TipoStreaming = "unario" | "server-streaming" | "client-streaming" | "bidirecional";
export interface Metodo {
  nome: string; requisicao: string; resposta: string;
  streaming: TipoStreaming; servico: string;
}
export interface Proto {
  pacote: string;
  mensagens: Mensagem[];
  metodos: Metodo[];
  enums: { nome: string; valores: { nome: string; numero: number }[] }[];
}

function semComentarios(proto: string): string {
  return proto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

function bloco(texto: string, inicio: number): { corpo: string; fim: number } {
  // inicio aponta para '{'
  let profundidade = 0;
  for (let i = inicio; i < texto.length; i++) {
    if (texto[i] === "{") profundidade++;
    if (texto[i] === "}") {
      profundidade--;
      if (profundidade === 0) return { corpo: texto.slice(inicio + 1, i), fim: i };
    }
  }
  return { corpo: texto.slice(inicio + 1), fim: texto.length };
}

export function parseProto(fonte: string): Proto {
  const texto = semComentarios(fonte);
  const pacote = texto.match(/\bpackage\s+([\w.]+)\s*;/)?.[1] ?? "";
  const mensagens: Mensagem[] = [];
  const enums: Proto["enums"] = [];
  const metodos: Metodo[] = [];

  for (const m of texto.matchAll(/\bmessage\s+(\w+)\s*\{/g)) {
    const { corpo } = bloco(texto, m.index + m[0].length - 1);
    const campos: CampoProto[] = [];
    // só o nível de cima: remove mensagens aninhadas e oneof mantém campos
    const nivel = corpo.replace(/\bmessage\s+\w+\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "");
    for (const c of nivel.matchAll(/(?:^|[;{])\s*(repeated\s+|optional\s+)?([\w.]+)\s+(\w+)\s*=\s*(\d+)\s*(?:\[[^\]]*\])?\s*(?=;)/gm)) {
      if (c[2] === "reserved" || c[2] === "option") continue;
      campos.push({ repetido: !!c[1]?.startsWith("repeated"), tipo: c[2], nome: c[3], numero: Number(c[4]) });
    }
    const reservados: number[] = [];
    for (const r of nivel.matchAll(/reserved\s+([\d,\s]+(?:to\s+\d+)?)\s*;/g)) {
      for (const parte of r[1].split(",")) {
        const faixa = parte.trim().match(/(\d+)\s+to\s+(\d+)/);
        if (faixa) for (let n = Number(faixa[1]); n <= Number(faixa[2]); n++) reservados.push(n);
        else if (/^\d+$/.test(parte.trim())) reservados.push(Number(parte.trim()));
      }
    }
    mensagens.push({ nome: m[1], campos, reservados });
  }

  for (const m of texto.matchAll(/\benum\s+(\w+)\s*\{/g)) {
    const { corpo } = bloco(texto, m.index + m[0].length - 1);
    const valores = [...corpo.matchAll(/(?:^|[;{])\s*(\w+)\s*=\s*(-?\d+)\s*(?=;)/gm)]
      .map((v) => ({ nome: v[1], numero: Number(v[2]) }));
    enums.push({ nome: m[1], valores });
  }

  for (const m of texto.matchAll(/\bservice\s+(\w+)\s*\{/g)) {
    const { corpo } = bloco(texto, m.index + m[0].length - 1);
    for (const r of corpo.matchAll(/rpc\s+(\w+)\s*\(\s*(stream\s+)?([\w.]+)\s*\)\s*returns\s*\(\s*(stream\s+)?([\w.]+)\s*\)/g)) {
      const reqStream = !!r[2], respStream = !!r[4];
      metodos.push({
        servico: m[1], nome: r[1], requisicao: r[3], resposta: r[5],
        streaming: reqStream && respStream ? "bidirecional"
          : respStream ? "server-streaming"
          : reqStream ? "client-streaming" : "unario",
      });
    }
  }
  return { pacote, mensagens, metodos, enums };
}

export interface Achado {
  severidade: "quebra" | "alerta" | "ok";
  regra: string;
  onde: string;
  mensagem: string;
}

export interface Relatorio {
  pacote: string;
  servicos: string[];
  metodos: Metodo[];
  mensagens: { nome: string; campos: number }[];
  porStreaming: Record<TipoStreaming, number>;
  achados: Achado[];
  compativel: boolean | null;
  veredito: string;
}

function inventario(p: Proto): Pick<Relatorio, "servicos" | "metodos" | "mensagens" | "porStreaming"> {
  const porStreaming: Record<TipoStreaming, number> = {
    "unario": 0, "server-streaming": 0, "client-streaming": 0, "bidirecional": 0,
  };
  for (const m of p.metodos) porStreaming[m.streaming]++;
  return {
    servicos: [...new Set(p.metodos.map((m) => m.servico))],
    metodos: p.metodos,
    mensagens: p.mensagens.map((m) => ({ nome: m.nome, campos: m.campos.length })),
    porStreaming,
  };
}

export function analisarProto(fonte: string): Relatorio {
  const p = parseProto(fonte);
  const achados: Achado[] = [];
  const nomesMsg = new Set(p.mensagens.map((m) => m.nome));
  for (const msg of p.mensagens) {
    const numeros = new Map<number, string>();
    for (const c of msg.campos) {
      if (numeros.has(c.numero)) {
        achados.push({ severidade: "quebra", regra: "numero-duplicado", onde: msg.nome,
          mensagem: `número ${c.numero} usado por ${numeros.get(c.numero)} e ${c.nome}` });
      }
      numeros.set(c.numero, c.nome);
      if (c.numero >= 19000 && c.numero <= 19999) {
        achados.push({ severidade: "quebra", regra: "numero-reservado-protobuf", onde: `${msg.nome}.${c.nome}`,
          mensagem: `número ${c.numero} está na faixa reservada do protobuf (19000–19999)` });
      }
      if (msg.reservados.includes(c.numero)) {
        achados.push({ severidade: "quebra", regra: "campo-em-reservado", onde: `${msg.nome}.${c.nome}`,
          mensagem: `campo usa número ${c.numero}, declarado reserved` });
      }
    }
  }
  for (const m of p.metodos) {
    for (const tipo of [m.requisicao, m.resposta]) {
      const base = tipo.split(".").pop() ?? tipo;
      if (!nomesMsg.has(base) && !tipo.includes("google.protobuf")) {
        achados.push({ severidade: "alerta", regra: "mensagem-nao-definida", onde: `${m.servico}.${m.nome}`,
          mensagem: `tipo ${tipo} não está definido neste .proto (import?)` });
      }
    }
  }
  const quebras = achados.filter((a) => a.severidade === "quebra").length;
  return {
    pacote: p.pacote, ...inventario(p), achados, compativel: null,
    veredito: quebras
      ? `${quebras} quebra(s) no próprio .proto — corrija antes de gerar código`
      : `${p.metodos.length} método(s), ${p.mensagens.length} mensagem(ns): fio limpo`,
  };
}

/** Compatibilidade antes → depois: o número do campo é o contrato. */
export function compararProtos(antesFonte: string, depoisFonte: string): Relatorio {
  const antes = parseProto(antesFonte);
  const depois = parseProto(depoisFonte);
  const achados: Achado[] = [];

  for (const msgAntes of antes.mensagens) {
    const msgDepois = depois.mensagens.find((m) => m.nome === msgAntes.nome);
    if (!msgDepois) {
      achados.push({ severidade: "quebra", regra: "mensagem-removida", onde: msgAntes.nome,
        mensagem: `mensagem ${msgAntes.nome} sumiu — clientes antigos quebram` });
      continue;
    }
    for (const c of msgAntes.campos) {
      const mesmoNumero = msgDepois.campos.find((d) => d.numero === c.numero);
      const mesmoNome = msgDepois.campos.find((d) => d.nome === c.nome);
      if (!mesmoNumero && !mesmoNome) {
        if (msgDepois.reservados.includes(c.numero)) {
          achados.push({ severidade: "ok", regra: "campo-removido-reservado", onde: `${msgAntes.nome}.${c.nome}`,
            mensagem: `campo ${c.nome} (${c.numero}) removido e número reservado — do jeito certo` });
        } else {
          achados.push({ severidade: "alerta", regra: "campo-removido-sem-reserva", onde: `${msgAntes.nome}.${c.nome}`,
            mensagem: `campo ${c.nome} (${c.numero}) removido sem reserved ${c.numero}; alguém pode reutilizar o número` });
        }
      } else if (mesmoNumero && mesmoNumero.nome !== c.nome) {
        achados.push({ severidade: "quebra", regra: "numero-reutilizado", onde: `${msgAntes.nome}.${c.numero}`,
          mensagem: `número ${c.numero} era ${c.nome} (${c.tipo}) e virou ${mesmoNumero.nome} (${mesmoNumero.tipo}) — dados antigos serão lidos errado` });
      } else if (mesmoNome && mesmoNome.numero !== c.numero) {
        achados.push({ severidade: "quebra", regra: "campo-renumerado", onde: `${msgAntes.nome}.${c.nome}`,
          mensagem: `campo ${c.nome} mudou de ${c.numero} para ${mesmoNome.numero} — o fio não sabe o nome, só o número` });
      } else if (mesmoNumero && mesmoNumero.tipo !== c.tipo) {
        achados.push({ severidade: "quebra", regra: "tipo-mudou", onde: `${msgAntes.nome}.${c.nome}`,
          mensagem: `campo ${c.nome} (${c.numero}) mudou de ${c.tipo} para ${mesmoNumero.tipo}` });
      } else if (mesmoNumero && mesmoNumero.repetido !== c.repetido) {
        achados.push({ severidade: "alerta", regra: "cardinalidade-mudou", onde: `${msgAntes.nome}.${c.nome}`,
          mensagem: `campo ${c.nome} ${c.repetido ? "era repeated e virou singular" : "era singular e virou repeated"}` });
      }
    }
    for (const d of msgDepois.campos) {
      if (!msgAntes.campos.some((c) => c.numero === d.numero)) {
        achados.push({ severidade: "ok", regra: "campo-novo", onde: `${msgDepois.nome}.${d.nome}`,
          mensagem: `campo novo ${d.nome} (${d.numero}, ${d.tipo}) — clientes antigos ignoram` });
      }
    }
  }

  for (const m of antes.metodos) {
    const novo = depois.metodos.find((d) => d.servico === m.servico && d.nome === m.nome);
    if (!novo) {
      achados.push({ severidade: "quebra", regra: "rpc-removido", onde: `${m.servico}.${m.nome}`,
        mensagem: `rpc ${m.nome} removido — quem chama recebe UNIMPLEMENTED` });
    } else if (novo.streaming !== m.streaming) {
      achados.push({ severidade: "quebra", regra: "streaming-mudou", onde: `${m.servico}.${m.nome}`,
        mensagem: `rpc ${m.nome} era ${m.streaming} e virou ${novo.streaming}` });
    } else if (novo.requisicao !== m.requisicao || novo.resposta !== m.resposta) {
      achados.push({ severidade: "quebra", regra: "assinatura-mudou", onde: `${m.servico}.${m.nome}`,
        mensagem: `rpc ${m.nome}: (${m.requisicao})→(${m.resposta}) virou (${novo.requisicao})→(${novo.resposta})` });
    }
  }
  for (const m of depois.metodos) {
    if (!antes.metodos.some((a) => a.servico === m.servico && a.nome === m.nome)) {
      achados.push({ severidade: "ok", regra: "rpc-novo", onde: `${m.servico}.${m.nome}`,
        mensagem: `rpc novo ${m.nome} (${m.streaming}) — aditivo, seguro` });
    }
  }

  const quebras = achados.filter((a) => a.severidade === "quebra").length;
  return {
    pacote: depois.pacote, ...inventario(depois), achados,
    compativel: quebras === 0,
    veredito: quebras
      ? `INCOMPATÍVEL: ${quebras} quebra(s) de contrato no fio`
      : "compatível: só mudanças aditivas ou remoções reservadas",
  };
}

export function resumoTexto(r: Relatorio): string {
  const linhas = [
    `pacote: ${r.pacote || "(sem package)"} · serviços: ${r.servicos.join(", ") || "—"} · métodos: ${r.metodos.length} · mensagens: ${r.mensagens.length}`,
    `streaming: unário ${r.porStreaming.unario} · server ${r.porStreaming["server-streaming"]} · client ${r.porStreaming["client-streaming"]} · bidirecional ${r.porStreaming.bidirecional}`,
    ...r.metodos.map((m) => `  rpc ${m.servico}.${m.nome}(${m.requisicao}) → (${m.resposta}) [${m.streaming}]`),
    `veredito: ${r.veredito}`,
    ...(r.achados.length
      ? r.achados.map((a) => `[${a.severidade}] ${a.regra} ${a.onde} — ${a.mensagem}`)
      : ["nenhum achado"]),
  ];
  return linhas.join("\n") + "\n";
}
