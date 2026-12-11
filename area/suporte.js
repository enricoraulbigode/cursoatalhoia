// Atalho IA · chat de suporte do aluno (botão flutuante)
import { A, esc } from './atalho.js';
const EMAIL = 'cursoatalhoia@gmail.com';

const css = `
.sup-bt{position:fixed;right:18px;bottom:18px;z-index:60;display:flex;align-items:center;gap:9px;height:52px;padding:0 20px 0 16px;border:0;border-radius:99px;background:var(--lime);color:#0e0f13;font:700 15px Poppins,sans-serif;box-shadow:0 5px 0 var(--limeD),0 14px 30px #0008;cursor:pointer;transition:transform .15s}
.sup-bt:hover{transform:translateY(-2px)}
.sup-bt svg{width:22px;height:22px}
.sup-bt .dot{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:#ff4d4d;color:#fff;font-size:11px;display:grid;place-items:center;border:2px solid var(--bg)}
.sup-pn{position:fixed;right:18px;bottom:84px;z-index:61;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 110px));display:flex;flex-direction:column;border:1px solid var(--line);border-radius:20px;background:var(--slab);box-shadow:0 24px 60px #000c;overflow:hidden;transform-origin:bottom right;animation:supIn .22s ease-out}
@keyframes supIn{from{opacity:0;transform:translateY(12px) scale(.96)}}
.sup-pn[hidden]{display:none}
.sup-hd{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--line);background:var(--slab2)}
.sup-hd img{width:38px;height:38px;border-radius:10px}
.sup-hd b{display:block;font-size:15px}.sup-hd small{color:var(--mut);font-size:12px}
.sup-hd button{margin-left:auto;background:none;border:0;color:var(--mut);font-size:22px;cursor:pointer;line-height:1}
.sup-ls{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:8px}
.sup-m{max-width:82%;padding:9px 13px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}
.sup-m.a{align-self:flex-end;background:var(--lime);color:#0e0f13;border-bottom-right-radius:4px}
.sup-m.e{align-self:flex-start;background:var(--slab2);border:1px solid var(--line);border-bottom-left-radius:4px}
.sup-m time{display:block;font-size:10.5px;opacity:.6;margin-top:3px}
.sup-vz{margin:auto;text-align:center;color:var(--mut);font-size:14px;padding:10px}
.sup-vz b{color:var(--ink);display:block;font-size:16px;margin-bottom:4px}
.sup-ft{border-top:1px solid var(--line);padding:10px}
.sup-ft form{display:flex;gap:8px;align-items:flex-end}
.sup-ft textarea{flex:1;resize:none;min-height:44px;max-height:120px;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:14px Poppins,sans-serif}
.sup-ft textarea:focus{outline:none;border-color:var(--lime)}
.sup-ft button{width:44px;height:44px;border-radius:12px;border:0;background:var(--lime);color:#0e0f13;cursor:pointer;display:grid;place-items:center}
.sup-ft button:disabled{opacity:.5}
.sup-ft p{margin:7px 2px 0;font-size:11.5px;color:var(--mut)}.sup-ft a{color:var(--lime)}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
const ic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
document.body.insertAdjacentHTML('beforeend', `
<button class="sup-bt" id="supBt" aria-label="Abrir suporte">${ic}Suporte</button>
<section class="sup-pn" id="supPn" hidden aria-label="Chat de suporte">
  <div class="sup-hd"><img src="img/icone.png" alt=""><div><b>Suporte Atalho IA</b><small>Respondemos o quanto antes por aqui</small></div><button id="supX" aria-label="Fechar">×</button></div>
  <div class="sup-ls" id="supLs"></div>
  <div class="sup-ft"><form id="supF"><textarea id="supT" rows="1" maxlength="2000" placeholder="Escreva sua dúvida…"></textarea><button id="supS" aria-label="Enviar"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20.5 21 12 3 3.5l2.6 7L14 12l-8.4 1.5z"/></svg></button></form>
  <p>Prefere e-mail? <a href="mailto:${EMAIL}">${EMAIL}</a></p></div>
</section>`);
const $ = id => document.getElementById(id);
let aberto = false, ult = '';
const hora = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

async function atualiza() {
  let l = [];
  try { const u = await A.usuario(); l = await A.suporteMsgs(u?.email) } catch { return }
  const nao = l.filter(m => m.de === 'admin' && !m.lida).length;
  const bt = $('supBt'); bt.querySelector('.dot')?.remove();
  if (nao && !aberto) bt.insertAdjacentHTML('beforeend', `<span class="dot">${nao}</span>`);
  if (!aberto) return;
  const chave = l.map(m => m.id).join(',');
  if (chave !== ult) {
    ult = chave;
    $('supLs').innerHTML = l.length ? l.map(m => `<div class="sup-m ${m.de === 'aluno' ? 'a' : 'e'}">${esc(m.texto)}<time>${m.de === 'admin' ? 'Enrico · ' : ''}${hora(m.criado_em)}</time></div>`).join('')
      : `<div class="sup-vz"><b>Ficou com alguma dúvida?</b>Manda aqui que a gente te ajuda: sobre as aulas, o acesso ou o seu projeto.</div>`;
    $('supLs').scrollTop = 1e9;
  }
  if (nao) A.suporteLer().catch(() => {});
}
$('supBt').onclick = () => { aberto = !aberto; $('supPn').hidden = !aberto; if (aberto) { ult = ''; atualiza(); $('supT').focus() } };
$('supX').onclick = () => { aberto = false; $('supPn').hidden = true };
$('supT').oninput = e => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px' };
$('supT').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('supF').requestSubmit() } };
$('supF').onsubmit = async e => {
  e.preventDefault(); const t = $('supT').value.trim(); if (!t) return;
  $('supS').disabled = true;
  try { await A.suporteEnviar(t); $('supT').value = ''; $('supT').style.height = 'auto'; await atualiza() }
  catch { alert(`Não deu pra enviar agora. Tente de novo ou mande para ${EMAIL}`) }
  $('supS').disabled = false;
};
atualiza(); setInterval(atualiza, 20000);
