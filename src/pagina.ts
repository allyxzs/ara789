import { PROTO_ANTES, PROTO_DEPOIS } from "./demo.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Página-objeto: duas latas ligadas por fio (telefone de lata) sobre mesa
// de central de cabos; achados penduram como etiquetas no fio.
export function paginaHTML(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 789 · gRPC Studio — telefone de lata</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Georgia,serif;color:#2b2118;background:#e8d5b5}
  .cena{position:relative;height:420px;overflow:hidden;background:linear-gradient(#f2dfba 0 62%,#b98a56 62% 63%,#9a6f42 63%)}
  .lata{position:absolute;top:150px;width:150px;height:190px;border-radius:14px/22px;
        background:repeating-linear-gradient(90deg,#c8ccd0 0 14px,#aeb4ba 14px 28px);
        border:3px solid #7d848c;box-shadow:inset 0 14px 0 #e3e7ea,inset 0 -14px 0 #8f979e,0 10px 16px rgba(60,40,20,.35);
        display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
  .lata.esq{left:7%;transform:rotate(-4deg)} .lata.dir{right:7%;transform:rotate(4deg)}
  .lata b{font-family:ui-monospace,monospace;font-size:19px;background:#f7ead2;padding:3px 12px;border:2px dashed #7a5c3e;border-radius:4px}
  .lata span{font-size:13px;font-style:italic;color:#4a3a28}
  .fio{position:absolute;left:calc(7% + 150px);right:calc(7% + 150px);top:225px;height:90px;
       border-bottom:4px solid #5d4630;border-radius:0 0 50% 50%/0 0 100% 100%}
  .etiqueta{position:absolute;top:288px;transform:translateX(-50%) rotate(-3deg);background:#fff8e6;
            border:2px solid #c0392b;color:#922b21;font-family:ui-monospace,monospace;font-size:13px;
            padding:5px 10px;border-radius:4px;box-shadow:0 4px 8px rgba(60,40,20,.3)}
  .etiqueta::before{content:"";position:absolute;left:50%;top:-16px;width:2px;height:16px;background:#5d4630}
  .letreiro{position:absolute;left:50%;top:24px;transform:translateX(-50%);text-align:center;max-width:560px}
  .letreiro h1{margin:0;font-size:34px}.letreiro small{display:block;font-size:13px;letter-spacing:.28em;color:#922b21}
  .letreiro p{font-style:italic;margin:8px 0 0}
  .central{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:10px}
  .central i{width:22px;height:22px;border-radius:50%;border:4px solid #5d4630;background:#2b2118}
  .central i.on{background:#c0392b}.central i.azul{background:#2471a3}.central i.verde{background:#229954}.central i.ouro{background:#b7950b}
  main{max-width:980px;margin:0 auto;padding:28px 22px 56px}
  .veredito{font-size:18px;font-style:italic;background:#fff8e6;border-left:6px solid #c0392b;padding:12px 16px;border-radius:0 8px 8px 0}
  .achado{display:flex;gap:14px;background:#fff8e6;border:1px solid #d8bd8f;border-radius:8px;padding:12px 16px;margin:10px 0}
  .achado i{flex:0 0 auto;width:18px;height:18px;border-radius:50%;margin-top:3px;border:3px solid #5d4630}
  .quebra i{background:#c0392b}.alerta i{background:#e8b33d}.ok i{background:#229954}
  .achado code{color:#922b21}
  .duas{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  @media(max-width:760px){.duas{grid-template-columns:1fr}.lata{width:110px}}
  label{font-size:14px;letter-spacing:.1em;color:#7a5c3e}
  textarea{width:100%;height:300px;margin-top:6px;background:#fffdf4;color:#2b2118;border:2px solid #d8bd8f;border-radius:8px;
           font-family:ui-monospace,monospace;font-size:12.5px;padding:12px}
  button{font-family:inherit;font-size:16px;cursor:pointer;background:#c0392b;color:#fff8e6;border:2px solid #922b21;border-radius:6px;padding:11px 22px;margin-top:14px}
  footer{text-align:center;font-style:italic;color:#7a5c3e;padding:0 20px 32px}
</style>
</head>
<body>
<section class="cena" aria-label="Duas latas ligadas por um fio sobre a mesa da central de cabos">
  <div class="letreiro"><h1><small>ARA 789</small>gRPC Studio</h1>
  <p>Cliente e servidor conversando pelo fio. O número de cada campo é o contrato: reutilizou, a conversa vira ruído.</p></div>
  <div class="lata esq"><b>cliente</b><span>stub gerado</span><span id="antes-info">v1</span></div>
  <div class="lata dir"><b>servidor</b><span>serviço Pedidos</span><span id="depois-info">v2</span></div>
  <div class="fio"></div>
  <div class="etiqueta" style="left:50%" id="etiqueta">número 3 reutilizado!</div>
  <div class="central" aria-hidden="true"><i class="on"></i><i class="azul"></i><i class="verde"></i><i class="ouro"></i><i></i><i></i></div>
</section>
<main>
  <p class="veredito" id="veredito">esticando o fio entre v1 e v2…</p>
  <div id="achados"></div>
  <h2>Teste o seu fio</h2>
  <div class="duas">
    <div><label for="antes">.PROTO ANTES</label><textarea id="antes" spellcheck="false">${esc(PROTO_ANTES)}</textarea></div>
    <div><label for="depois">.PROTO DEPOIS</label><textarea id="depois" spellcheck="false">${esc(PROTO_DEPOIS)}</textarea></div>
  </div>
  <button id="comparar" type="button">Comparar pelo fio</button>
  <span id="aviso" role="status"></span>
</main>
<footer>ARA 789 roda só em 127.0.0.1:7890 — seus .proto não saem da máquina.</footer>
<script>
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(r){
  $('veredito').textContent=r.veredito+' — '+r.metodos.length+' rpcs ('+
    r.porStreaming.unario+' unário, '+r.porStreaming['server-streaming']+' server, '+
    r.porStreaming['client-streaming']+' client, '+r.porStreaming.bidirecional+' bidirecional)';
  const quebra=r.achados.find(a=>a.severidade==='quebra');
  $('etiqueta').textContent=quebra?quebra.regra+' em '+quebra.onde:'fio limpo — sem quebra';
  $('etiqueta').style.borderColor=quebra?'#c0392b':'#229954';
  $('achados').innerHTML=r.achados.length?r.achados.map(a=>
    '<div class="achado '+a.severidade+'"><i></i><div><code>'+esc(a.regra)+'</code> <b>'+esc(a.onde)+'</b><br>'+esc(a.mensagem)+'</div></div>').join('')
    :'<div class="achado ok"><i></i><div>Nenhum achado.</div></div>';
}
fetch('/api/demo').then(r=>r.json()).then(d=>render(d.relatorio)).catch(()=>{$('veredito').textContent='API local fora do ar.'});
$('comparar').addEventListener('click',()=>{
  fetch('/api/analisar',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({antes:$('antes').value,depois:$('depois').value})})
    .then(r=>r.json()).then(r=>{$('aviso').textContent='comparação pronta.';render(r);window.scrollTo({top:420,behavior:'smooth'})})
    .catch(()=>{$('aviso').textContent='Falha ao chamar a API local.'});
});
</script>
</body>
</html>
`;
}
