// Atalho IA · cliente da área de membros
// Sem SUPABASE configurado, roda em modo demonstração (dados de exemplo no navegador).
const CFG = window.ATALHO_CFG || {};
const DEMO = !CFG.url || !CFG.anon;
const sb = DEMO ? null : window.supabase.createClient(CFG.url, CFG.anon);

const guarda = {
  ler(k, p) { try { return JSON.parse(localStorage.getItem(k)) ?? p } catch { return p } },
  por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
};

let demoCurso = null;
async function cursoDemo() {
  if (demoCurso) return demoCurso;
  const salvo = guarda.ler('atalho_demo_curso', null);
  if (salvo) return (demoCurso = salvo);
  const r = await fetch('area/curso-demo.json'); const base = await r.json();
  demoCurso = base.map(m => ({ id: 'm' + m.ordem, ordem: m.ordem, titulo: m.titulo, descricao: m.descricao,
    aulas: m.aulas.map(a => ({ id: `a${m.ordem}-${a.ordem}`, modulo_id: 'm' + m.ordem, ordem: a.ordem, titulo: a.titulo,
      descricao: '', video_url: '', duracao: '', materiais: [], publicada: true })) }));
  return demoCurso;
}
const salvaDemo = () => guarda.por('atalho_demo_curso', demoCurso);

export const A = {
  DEMO,
  async usuario() {
    if (DEMO) return guarda.ler('atalho_demo_user', null);
    const { data } = await sb.auth.getSession(); return data.session?.user ?? null;
  },
  nome(u) { return (u?.user_metadata?.nome || u?.email || '').split(/[ @]/)[0].replace(/^./, c => c.toUpperCase()) },
  async entrar(email, senha) {
    if (DEMO) { guarda.por('atalho_demo_user', { email, user_metadata: { nome: 'Aluno' } }); return }
    const { error } = await sb.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : error.message);
  },
  async linkAcesso(email) {
    if (DEMO) return;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: new URL('nova-senha.html', location.href).href } });
    if (error) throw new Error(/rate|seconds/i.test(error.message) ? 'Muitas tentativas. Espere um pouco e tente de novo.' : error.message);
  },
  async novaSenha(senha) {
    if (DEMO) return;
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) throw new Error(error.message);
  },
  async sair() { if (DEMO) localStorage.removeItem('atalho_demo_user'); else await sb.auth.signOut(); location.href = 'entrar.html' },
  async ativar(session_id, senha) {
    if (DEMO) return { email: 'aluno@exemplo.com', nome: 'Aluno', ok: !!senha };
    const { data, error } = await sb.functions.invoke('ativar', { body: { session_id, senha } });
    if (error) { let m = 'Não deu pra ativar agora.'; try { m = (await error.context.json()).erro || m } catch {} ; throw new Error(m) }
    return data;
  },
  async videoUrl(chave) {
    const { data, error } = await sb.functions.invoke('video', { body: { chave } });
    if (error || !data?.url) throw error || new Error(data?.erro || 'sem url');
    return data.url;
  },
  async ehAdmin() {
    if (DEMO) return true;
    const { data } = await sb.rpc('eh_admin'); return !!data;
  },
  async curso() {
    if (DEMO) return structuredClone(await cursoDemo());
    const [{ data: mods, error }, { data: aulas }] = await Promise.all([
      sb.from('modulos').select('*').order('ordem'),
      sb.from('aulas').select('*').order('ordem'),
    ]);
    if (error) throw error;
    return (mods || []).map(m => ({ ...m, aulas: (aulas || []).filter(a => a.modulo_id === m.id) }));
  },
  async temAcesso() {
    if (DEMO) return true;
    const { data } = await sb.rpc('tem_acesso'); return !!data;
  },
  async feitas() {
    if (DEMO) return new Set(guarda.ler('atalho_demo_prog', []));
    const { data } = await sb.from('progresso').select('aula_id'); return new Set((data || []).map(r => r.aula_id));
  },
  async marcar(aulaId, feito) {
    if (DEMO) { const s = new Set(guarda.ler('atalho_demo_prog', [])); feito ? s.add(aulaId) : s.delete(aulaId); guarda.por('atalho_demo_prog', [...s]); return }
    const u = await A.usuario();
    if (feito) await sb.from('progresso').upsert({ user_id: u.id, aula_id: aulaId });
    else await sb.from('progresso').delete().eq('aula_id', aulaId).eq('user_id', u.id);
  },
  // ---- admin
  async salvar(tabela, linha) {
    if (DEMO) {
      await cursoDemo();
      if (tabela === 'modulos') {
        let m = demoCurso.find(x => x.id === linha.id);
        if (!m) { m = { id: 'm' + Date.now(), aulas: [] }; demoCurso.push(m) }
        Object.assign(m, linha, { id: m.id }); salvaDemo(); return m;
      }
      const m = demoCurso.find(x => x.id === linha.modulo_id);
      demoCurso.forEach(x => x.aulas = x.aulas.filter(a => a.id !== linha.id || x === m));
      let a = m.aulas.find(x => x.id === linha.id);
      if (!a) { a = { id: 'a' + Date.now(), materiais: [], publicada: true }; m.aulas.push(a) }
      Object.assign(a, linha, { id: a.id }); m.aulas.sort((x, y) => x.ordem - y.ordem); salvaDemo(); return a;
    }
    const { id, aulas, ...resto } = linha;
    const q = id ? sb.from(tabela).update(resto).eq('id', id).select().single() : sb.from(tabela).insert(resto).select().single();
    const { data, error } = await q; if (error) throw error; return data;
  },
  async excluir(tabela, id) {
    if (DEMO) { await cursoDemo(); if (tabela === 'modulos') demoCurso = demoCurso.filter(m => m.id !== id); else demoCurso.forEach(m => m.aulas = m.aulas.filter(a => a.id !== id)); salvaDemo(); return }
    const { error } = await sb.from(tabela).delete().eq('id', id); if (error) throw error;
  },
  async alunos() {
    if (DEMO) return guarda.ler('atalho_demo_alunos', [{ email: 'aluno@exemplo.com', nome: 'Aluno Exemplo', status: 'ativa', criado_em: new Date().toISOString() }]);
    const { data } = await sb.from('compras').select('*').order('criado_em', { ascending: false }); return data || [];
  },
  async salvarAluno(email, status, nome) {
    email = email.trim().toLowerCase();
    if (DEMO) { const l = await A.alunos(); const x = l.find(a => a.email === email); x ? (x.status = status) : l.unshift({ email, nome, status, criado_em: new Date().toISOString() }); guarda.por('atalho_demo_alunos', l); return }
    const { error } = await sb.from('compras').upsert({ email, status, ...(nome ? { nome } : {}) }); if (error) throw error;
  },
  // ---- suporte (chat aluno <-> admin)
  async suporteMsgs(email) {
    if (DEMO) return guarda.ler('atalho_demo_sup', []).filter(m => !email || m.aluno_email === email);
    let q = sb.from('suporte').select('*').order('criado_em');
    if (email) q = q.eq('aluno_email', email.toLowerCase());
    const { data, error } = await q; if (error) throw error; return data || [];
  },
  async suporteEnviar(texto, alunoEmail) {
    texto = String(texto || '').trim().slice(0, 2000); if (!texto) return;
    const u = await A.usuario();
    const linha = alunoEmail ? { aluno_email: alunoEmail.toLowerCase(), de: 'admin', texto }
      : { aluno_email: (u?.email || '').toLowerCase(), nome: u?.user_metadata?.nome || null, de: 'aluno', texto };
    if (DEMO) { const l = guarda.ler('atalho_demo_sup', []); l.push({ ...linha, id: Date.now(), lida: false, criado_em: new Date().toISOString() }); guarda.por('atalho_demo_sup', l); return }
    const { error } = await sb.from('suporte').insert(linha); if (error) throw error;
  },
  async suporteLer(alunoEmail) {
    if (DEMO) { const l = guarda.ler('atalho_demo_sup', []); l.forEach(m => { if (alunoEmail ? (m.aluno_email === alunoEmail && m.de === 'aluno') : m.de === 'admin') m.lida = true }); guarda.por('atalho_demo_sup', l); return }
    await sb.rpc('suporte_ler', alunoEmail ? { p_email: alunoEmail } : {});
  },
};

// vídeo: YouTube (não listado), Vimeo, Bunny ou .mp4
export function embed(url) {
  if (!url) return '';
  if (/^r2:/.test(url)) return `<video data-r2="${url.slice(3).replace(/"/g,'')}" controls playsinline controlslist="nodownload" disablepictureinpicture oncontextmenu="return false" preload="metadata"></video>`;
  let m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  if (m) return `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen title="Aula"></iframe>`;
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (m) return `<iframe src="https://player.vimeo.com/video/${m[1]}${m[2] ? '?h=' + m[2] : ''}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Aula"></iframe>`;
  if (/\.(mp4|webm|m3u8)(\?|$)/i.test(url)) return `<video src="${url}" controls playsinline controlslist="nodownload"></video>`;
  if (/^https:\/\//.test(url)) return `<iframe src="${url}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Aula"></iframe>`;
  return '';
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function avisoDemo() {
  if (!DEMO) return;
  const d = document.createElement('div'); d.className = 'aviso-demo'; d.textContent = 'Modo demonstração · conectar Supabase para valer';
  document.body.append(d);
}
export function confete(x, y) {
  const cores = ['#c6ff3d', '#ffffff', '#7aa814', '#e8ffb0'];
  for (let i = 0; i < 26; i++) {
    const c = document.createElement('i'); c.className = 'confete';
    const ang = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
    c.style.cssText = `left:${x}px;top:${y}px;background:${cores[i % 4]};--x:${Math.cos(ang) * d}px;--y:${Math.sin(ang) * d + 80}px;--r:${Math.random() * 720}deg`;
    document.body.append(c); setTimeout(() => c.remove(), 1200);
  }
}
