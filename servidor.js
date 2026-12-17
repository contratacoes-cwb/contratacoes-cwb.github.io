/* =========================================================
   Rota Certa — ligação com a planilha Google (Apps Script)
   © 2026 Rota Certa. Todos os direitos reservados.

   O conteúdo que o gerente edita (limites, prazos, textos) fica
   na planilha e chega a todos os aparelhos. Sem internet, o app
   usa a última cópia recebida.
   ========================================================= */
'use strict';

/* Endereço do "App da Web" publicado no Apps Script */
const API_URL = 'https://script.google.com/macros/s/AKfycbxyUXO0vv8RRL7HaQoabaF7_kivU6a_ip-3OQjG6pjs9y9duHq6ZGuS4GD6PhHwzCgwMQ/exec';
const CHAVE_CONTEUDO = 'rotacerta.conteudo';

const clonar = o => JSON.parse(JSON.stringify(o));
const PADRAO = { limites: clonar(LIMITES), prazos: clonar(PRAZOS), rotas: clonar(ROTAS), estrategica: clonar(ESTRATEGICA) };
const CAMPOS_LIMITES = ['dispensaObrasEng', 'dispensaComprasServ', 'manutVeiculosForaSoma', 'prontoPagamento', 'tecnicaPreco', 'grandeVulto'];
const CAMPOS_ROTA = { passos: 3, extras: 3, riscos: 3, juris: 2 };
let CONTEUDO = {};
let CONTEUDO_EM = '';

/* lista de linhas de texto: [[título, descrição, referência], ...] */
const listaValida = (l, n) => Array.isArray(l) && l.every(x => Array.isArray(x) && x.length === n && x.every(s => typeof s === 'string'));

/* Volta tudo ao padrão e aplica o que o gerente editou */
function aplicarConteudo(c) {
  CONTEUDO = c && typeof c === 'object' ? c : {};
  Object.assign(LIMITES, clonar(PADRAO.limites));
  Object.keys(PRAZOS).forEach(k => Object.assign(PRAZOS[k], PADRAO.prazos[k]));
  Object.keys(ROTAS).forEach(k => Object.assign(ROTAS[k], clonar(PADRAO.rotas[k])));
  Object.assign(ESTRATEGICA, clonar(PADRAO.estrategica));
  RECADO.texto = '';

  const L = CONTEUDO.limites;
  if (L && typeof L === 'object') {
    CAMPOS_LIMITES.forEach(k => { const n = Number(L[k]); if (n > 0) LIMITES[k] = n; });
    if (Number(L.ano) > 2000) LIMITES.ano = Number(L.ano);
    if (typeof L.fonte === 'string' && L.fonte.trim()) LIMITES.fonte = L.fonte.trim();
  }
  const P = CONTEUDO.prazos;
  if (P && typeof P === 'object') Object.keys(PRAZOS).forEach(k => {
    const x = P[k], min = Number(x && x.min), max = Number(x && x.max);
    if (min > 0 && max >= min) PRAZOS[k] = { min, max };
  });
  Object.keys(ROTAS).forEach(k => {
    const r = CONTEUDO['rota:' + k];
    if (!r || typeof r !== 'object') return;
    if (typeof r.resumo === 'string' && r.resumo.trim()) ROTAS[k].resumo = r.resumo;
    Object.entries(CAMPOS_ROTA).forEach(([campo, n]) => { if (listaValida(r[campo], n)) ROTAS[k][campo] = r[campo]; });
  });
  const E = CONTEUDO.estrategica;
  if (E && typeof E === 'object') {
    if (typeof E.titulo === 'string' && E.titulo.trim()) ESTRATEGICA.titulo = E.titulo;
    if (typeof E.texto === 'string') ESTRATEGICA.texto = E.texto;
    if (listaValida(E.pontos, 3)) ESTRATEGICA.pontos = E.pontos;
  }
  if (CONTEUDO.recado && typeof CONTEUDO.recado.texto === 'string') RECADO.texto = CONTEUDO.recado.texto.trim();
}

/* Valores efetivos de uma seção (o que está valendo agora), para a edição */
function valorAtual(chave) {
  if (chave === 'recado') return { texto: RECADO.texto };
  if (chave === 'prazos') return clonar(PRAZOS);
  if (chave === 'limites') { const o = { ano: LIMITES.ano, fonte: LIMITES.fonte }; CAMPOS_LIMITES.forEach(k => { o[k] = LIMITES[k]; }); return o; }
  if (chave === 'estrategica') return clonar(ESTRATEGICA);
  const k = chave.slice(5), R = ROTAS[k];
  return clonar({ resumo: R.resumo, passos: R.passos, extras: R.extras, riscos: R.riscos, juris: R.juris });
}

/* Cópia guardada no aparelho: aplica já, antes da primeira tela */
(() => {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE_CONTEUDO));
    if (c && c.dados) { aplicarConteudo(c.dados); CONTEUDO_EM = c.em || ''; }
  } catch (e) {}
})();

function guardarConteudo(dados, em) {
  aplicarConteudo(dados);
  CONTEUDO_EM = em || CONTEUDO_EM;
  try { localStorage.setItem(CHAVE_CONTEUDO, JSON.stringify({ dados, em: CONTEUDO_EM })); } catch (e) {}
}

/* Conversa com o Apps Script. GET para ler o conteúdo; POST (texto simples, sem pré-verificação) para o resto. */
async function api(acao, dados = {}) {
  if (!API_URL) throw new Error('O servidor do Rota Certa ainda não foi configurado.');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = acao === 'conteudo'
      ? await fetch(API_URL + '?acao=conteudo&t=' + Date.now(), { signal: ctrl.signal, cache: 'no-store' })
      : await fetch(API_URL, { method: 'POST', body: JSON.stringify(Object.assign({ acao }, dados)), signal: ctrl.signal });
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('O servidor respondeu de um jeito inesperado. Tente de novo.'); }
    if (!j.ok) { const e = new Error(j.erro || 'Não foi possível concluir.'); e.codigo = j.codigo; throw e; }
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('O servidor demorou para responder. Tente de novo.');
    if (e instanceof TypeError) throw new Error(navigator.onLine ? 'Não foi possível falar com o servidor. Tente de novo.' : 'Você está sem internet. Conecte-se e tente de novo.');
    throw e;
  } finally { clearTimeout(t); }
}

/* Busca o conteúdo mais novo. Devolve true se algo mudou. */
let ultimaBusca = 0;
async function buscarConteudo() {
  if (!API_URL) return false;
  ultimaBusca = Date.now();
  const j = await api('conteudo');
  const novo = j.conteudo || {};
  if (JSON.stringify(novo) === JSON.stringify(CONTEUDO)) return false;
  guardarConteudo(novo, j.atualizado);
  return true;
}
