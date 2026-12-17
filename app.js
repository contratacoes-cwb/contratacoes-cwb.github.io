/* =========================================================
   Rota Certa — telas do Assistente de Contratações
   © 2026 Rota Certa. Todos os direitos reservados.
   ========================================================= */
'use strict';

const VERSAO_APP = '1.3.0';
/* Rodando como app da web do Google Apps Script (igual ao Portaria S4)? */
const NO_GOOGLE = /(^|\.)googleusercontent\.com$/.test(location.hostname);
const CHAVE_HIST = 'rotacerta.historico';
const CHAVE_TEMA = 'rotacerta.tema';
const CHAVE_REMETENTE = 'rotacerta.remetente';
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (id, extra = '') => `<svg class="ico" aria-hidden="true" ${extra}><use href="#i-${id}"/></svg>`;
const tipoDe = id => TIPOS_OBJETO.find(t => t.id === id);
const ICONE_TIPO = { compra: 'caixa', servico: 'maleta', servEng: 'capacete', obra: 'predio', veiculos: 'carro', tecnico: 'capelo', artistico: 'mic', imovel: 'casa' };
const PERGUNTA_COMUM = ['compra', 'servico', 'servEng', 'obra'];
const SEM_VALOR_OBRIGATORIO = ['imovel', 'artistico'];
const ehLicitacao = rota => ['pregao', 'concorrencia', 'concorrenciaTec'].includes(rota);
const STATUS = {
  recomendado: { txt: 'Mais compatível', ico: 'ok' },
  possivel: { txt: 'Compatível', ico: 'ok' },
  naocabe: { txt: 'Não compatível', ico: 'x' }
};
const pill = s => `<span class="pill ${s}">${ico(STATUS[s].ico)}${STATUS[s].txt}</span>`;

/* As 5 "linhas" (famílias de caminhos), como no mapa do transporte */
const LINHAS = [
  { cor: 'dispensa', nome: 'Dispensa por valor', txt: 'Valor dentro do limite da lei. O caminho mais rápido.', rota: 'dispensaValor' },
  { cor: 'especial', nome: 'Dispensas especiais', txt: 'Emergência ou licitação deserta/fracassada.', rota: 'dispensaEmerg' },
  { cor: 'inex', nome: 'Inexigibilidade', txt: 'Competição inviável: exclusivo, artista, notória especialização.', rota: 'inexExclusivo' },
  { cor: 'pregao', nome: 'Pregão', txt: 'Licitação para bens e serviços comuns.', rota: 'pregao' },
  { cor: 'concorrencia', nome: 'Concorrência', txt: 'Licitação para obras e objetos especiais.', rota: 'concorrencia' }
];

/* ---------- estado ---------- */
const novaConsulta = () => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), criada: new Date().toISOString(),
  tipo: '', descricao: '', comum: true, valor: 0, somaAno: 0, dobro: false,
  estrategica: '', emergencia: false, deserta: false, exclusivo: false, notoria: false, credenciamento: false,
  variosFornecedores: 'sim', checks: {}, minutas: {}
});
const st = {
  tela: 'inicio', d: novaConsulta(), passo: 0, rotaSel: null, aba: 'trajeto',
  rapida: { grupo: 'II', valor: 0 },
  sim: { tipo: 'compra', comum: true, valor: 50000 }
};

/* ---------- dinheiro ---------- */
function mascaraReais(el) {
  const dig = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 15);
  if (!dig) { el.value = ''; return 0; }
  const n = parseInt(dig, 10) / 100;
  el.value = n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n;
}
const reaisCampo = v => v ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

/* ---------- histórico (fica no aparelho) ---------- */
function historico() { try { return JSON.parse(localStorage.getItem(CHAVE_HIST)) || []; } catch (e) { return []; } }
function gravarHist(lista) {
  try { localStorage.setItem(CHAVE_HIST, JSON.stringify(lista.slice(0, 80))); return true; }
  catch (e) { toast('Não foi possível salvar neste aparelho (memória cheia ou navegação privada).'); return false; }
}
function salvarHist(d) { gravarHist([JSON.parse(JSON.stringify(d)), ...historico().filter(x => x.id !== d.id)]); }

/* ---------- toast, modal, cópia ---------- */
let toastT;
function toast(msg, botao, acao, tempo = 3200) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>` + (botao ? `<button type="button">${esc(botao)}</button>` : '');
  if (botao) t.querySelector('button').onclick = () => { t.classList.remove('on'); acao(); };
  t.classList.add('on');
  clearTimeout(toastT);
  if (tempo) toastT = setTimeout(() => t.classList.remove('on'), tempo);
}
function modal(html, cls = '') {
  $('#modalRaiz').innerHTML = `<div class="modal-fundo" data-acao="fecharModal"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  const b = $('#modalRaiz').querySelector('.modal button:last-child'); b && b.focus();
}
const fecharModal = () => { $('#modalRaiz').innerHTML = ''; };
async function copiar(texto, msg) {
  try { await navigator.clipboard.writeText(texto); toast(msg); return; } catch (e) {}
  const ta = Object.assign(document.createElement('textarea'), { value: texto });
  ta.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  toast(ok ? msg : 'Não foi possível copiar automaticamente. Selecione o texto e copie.');
}

/* ---------- navegação ---------- */
function ir(tela, opts = {}) {
  if (st.tela === 'gerente' && tela !== 'gerente' && g.sujo) return seguro(() => ir(tela, opts));
  st.tela = tela;
  if (!opts.semHash && location.hash !== '#' + tela) { try { history.pushState(null, '', '#' + tela); } catch (e) {} }
  const ativa = tela === 'resultado' ? 'consulta' : tela;
  document.querySelectorAll('[data-tela]').forEach(b => {
    b.classList.toggle('ativo', b.dataset.tela === ativa);
    b.toggleAttribute('aria-current', b.dataset.tela === ativa);
  });
  render(true);
  if (!opts.manterRolagem) window.scrollTo(0, 0);
  if (opts.ancora) { const a = document.getElementById(opts.ancora); a && a.scrollIntoView({ block: 'start' }); }
  try { main.focus({ preventScroll: true }); } catch (e) {}
}
window.addEventListener('popstate', () => {
  const t = location.hash.slice(1) || 'inicio';
  ir(t === 'resultado' && !st.d.tipo ? 'consulta' : t, { semHash: true });
});

const TELAS = { inicio: telaInicio, consulta: telaConsulta, resultado: telaResultado, simulador: telaSimulador, guia: telaGuia, historico: telaHistorico, gerente: telaGerente };
function render(nova) {
  main.innerHTML = (TELAS[st.tela] || telaInicio)();
  main.classList.toggle('anima', !!nova);
  if (['consulta', 'gerente'].includes(st.tela) && matchMedia('(pointer:fine)').matches) { const f = main.querySelector('[data-foco]'); f && f.focus(); }
}

/* ================= INÍCIO ================= */
function telaInicio() {
  const r = st.rapida;
  return `
  <section class="hero">
    <div class="hero-txt">
      <div class="kicker"><span class="bolinha" data-linha="dispensa"></span>Lei 14.133/2021 · valores de ${LIMITES.ano}</div>
      <h2>Qual é a <em>rota certa</em> para a sua contratação?</h2>
      <p class="lead">Diga o que precisa contratar e quanto custa. O Rota Certa mostra se dá para fazer dispensa, inexigibilidade ou se é preciso licitar. Também traz o passo a passo, os riscos, a lei e a minuta da justificativa, pronta para o processo.</p>
      <div class="acoes" style="margin-top:0">
        <button class="btn acao grande" data-acao="nova">${ico('rota')} Começar consulta</button>
        <button class="btn sec grande" data-tela-ir="simulador">${ico('ajuste')} Simular valores</button>
      </div>
    </div>
    <div class="rapida" aria-live="polite">
      <h3>${ico('ok')} Consulta rápida</h3>
      <div class="seg cheio" role="group" aria-label="Tipo de objeto">
        <button class="${r.grupo === 'II' ? 'sel' : ''}" data-acao="rapGrupo" data-v="II">Compra ou serviço</button>
        <button class="${r.grupo === 'I' ? 'sel' : ''}" data-acao="rapGrupo" data-v="I">Obra ou engenharia</button>
      </div>
      <label class="visualmente-oculto" for="rapValor">Valor estimado em reais</label>
      <div class="campo-reais"><span>R$</span><input id="rapValor" type="text" inputmode="numeric" autocomplete="off" placeholder="0,00" data-rapida value="${reaisCampo(r.valor)}"></div>
      <div id="rapResp">${respostaRapida()}</div>
    </div>
  </section>

  ${RECADO.texto ? `<section class="recado" aria-label="Recado do gerente">${ico('chat')}<div><b>Recado do gerente</b><p>${quebras(RECADO.texto)}</p></div></section>` : ''}

  <section class="linhas-mapa">
    <h2 class="titulo-sec">As 5 linhas para contratar</h2>
    <div class="linhas">
      ${LINHAS.map(l => { const R = ROTAS[l.rota], p = PRAZOS[R.prazo]; return `
      <button class="linha-card" data-linha="${l.cor}" data-acao="verLinha" data-v="${l.rota}">
        <b><span class="bolinha"></span>${esc(l.nome)}</b>
        <p>${esc(l.txt)}</p>
        <span class="num">${p.min}–${p.max} dias · referência</span>
      </button>`; }).join('')}
    </div>
  </section>

  <section class="limites">
    <div class="limite"><span class="bolinha" data-linha="dispensa"></span><div><span class="mini">Dispensa · compras e serviços (art. 75, II)</span><span class="valor">${fmt(LIMITES.dispensaComprasServ)}</span></div></div>
    <div class="limite"><span class="bolinha" data-linha="dispensa"></span><div><span class="mini">Dispensa · obras, engenharia e manutenção de veículos (art. 75, I)</span><span class="valor">${fmt(LIMITES.dispensaObrasEng)}</span></div></div>
  </section>
  <p class="aviso-legal">${esc(LIMITES.fonte)}. Ferramenta de apoio à decisão: não substitui a análise da área de compras nem o parecer jurídico (art. 53 da Lei 14.133/2021).</p>`;
}
function respostaRapida() {
  const r = st.rapida;
  const lim = r.grupo === 'I' ? LIMITES.dispensaObrasEng : LIMITES.dispensaComprasServ;
  if (!r.valor) return `<div class="resposta-rapida" data-linha="dispensa" style="border-left-color:var(--linha-forte)"><b>Digite o valor estimado</b><span class="mini">A resposta aparece na hora.</span></div>`;
  const cabe = r.valor <= lim;
  return `<div class="resposta-rapida" data-linha="${cabe ? 'dispensa' : 'pregao'}">
    <b>${cabe ? 'Cabe dispensa por valor' : 'Precisa licitar'}</b>
    <span class="mini">${cabe
      ? `Sobram ${fmt(lim - r.valor)} até o limite de ${fmt(lim)}, desde que a soma do ano com o mesmo ramo também caiba.`
      : `Passou ${fmt(r.valor - lim)} do limite de ${fmt(lim)}. ${r.grupo === 'I' ? 'Obras: concorrência. Serviço comum de engenharia: pregão.' : 'Se for comum: pregão. Se for especial: concorrência.'}`}</span>
  </div>
  <button class="btn sec" data-acao="rapCompleta">Ver o caminho completo ${ico('seta')}</button>`;
}

/* ================= CONSULTA (passo a passo) ================= */
const NOMES_PASSO = { tipo: 'Objeto', comum: 'Natureza', valor: 'Valor', situacao: 'Situação' };
function passosConsulta() {
  const p = ['tipo'];
  if (PERGUNTA_COMUM.includes(st.d.tipo)) p.push('comum');
  p.push('valor', 'situacao');
  return p;
}
function telaConsulta() {
  const lista = passosConsulta();
  st.passo = Math.min(st.passo, lista.length - 1);
  const atual = lista[st.passo];
  const ultimo = st.passo === lista.length - 1;
  const pode = atual !== 'tipo' || !!st.d.tipo;
  return `
  <div class="card">
    <ol class="estacoes" aria-label="Progresso">
      ${lista.map((p, i) => `<li class="${i < st.passo ? 'feito' : i === st.passo ? 'atual' : ''}" ${i === st.passo ? 'aria-current="step"' : ''}><span class="pt">${i < st.passo ? ico('ok') : ''}</span>${NOMES_PASSO[p]}</li>`).join('')}
    </ol>
    <div class="mini" style="margin:-14px 0 10px;font-weight:700">Passo ${st.passo + 1} de ${lista.length} · ${NOMES_PASSO[atual]}</div>
    ${({ tipo: passoTipo, comum: passoComum, valor: passoValor, situacao: passoSituacao })[atual]()}
    <div class="acoes fixa">
      ${st.passo > 0 ? `<button class="btn sec" data-acao="voltar">${ico('voltar')} Voltar</button>` : ''}
      <button class="btn ${ultimo ? 'acao' : ''}" data-acao="${ultimo ? 'ver' : 'avancar'}" ${pode ? '' : 'disabled'}>${ultimo ? `Ver minha rota ${ico('ok')}` : `Continuar ${ico('seta')}`}</button>
    </div>
  </div>`;
}
function passoTipo() {
  return `
  <h2 class="pergunta">Qual é o objeto da contratação?</h2>
  <p class="sub" style="margin:0">É um bem (compra), um serviço, uma obra…? Escolha o que mais se aproxima.</p>
  <div class="opcoes" role="radiogroup" aria-label="Tipo de objeto">${TIPOS_OBJETO.map(t => `
    <button class="opcao ${st.d.tipo === t.id ? 'sel' : ''}" role="radio" aria-checked="${st.d.tipo === t.id}" data-acao="tipo" data-v="${t.id}">
      <span class="ic">${ico(ICONE_TIPO[t.id])}</span><span><b>${esc(t.titulo)}</b><small>${esc(t.ex)}</small></span>
    </button>`).join('')}
  </div>
  <div class="campo">
    <label for="desc">Descreva em poucas palavras <span class="mini">(opcional, entra na minuta)</span></label>
    <input type="text" id="desc" data-campo="descricao" maxlength="160" placeholder="Ex.: material de expediente para a secretaria" value="${esc(st.d.descricao)}">
  </div>`;
}
function passoComum() {
  const obra = st.d.tipo === 'obra';
  const op = (v, t, s, i) => `<button class="opcao ${st.d.comum === v ? 'sel' : ''}" role="radio" aria-checked="${st.d.comum === v}" data-acao="comum" data-v="${v}"><span class="ic">${ico(i)}</span><span><b>${t}</b><small>${s}</small></span></button>`;
  return `
  <h2 class="pergunta">Qual é a natureza da contratação?</h2>
  <p class="sub" style="margin:0">${obra
    ? 'Obra comum usa padrões e projetos usuais de mercado. Isso muda o prazo mínimo do edital (art. 55, II).'
    : 'Comum é o que pode ser descrito com especificações usuais de mercado e comparado pelo preço (art. 6º, XIII).'}</p>
  <div class="opcoes" role="radiogroup">
    ${obra
      ? op(true, 'Obra comum', 'Reforma, ampliação ou construção com soluções usuais.', 'ok') + op(false, 'Obra especial', 'Alta complexidade técnica, soluções não usuais.', 'capacete')
      : op(true, 'Comum — padrão de mercado', 'Vários fornecedores vendem algo equivalente. Ex.: papel A4, limpeza, manutenção predial.', 'ok') + op(false, 'Especial — exige avaliação técnica', 'É preciso comparar qualidade técnica, não só preço. Ex.: solução sob medida.', 'capelo')}
  </div>
  <div class="dica">${ico('info')}<span>Na dúvida, a maioria das ${obra ? 'obras da rotina' : 'compras e serviços do dia a dia'} é <b>comum</b>.</span></div>`;
}
function passoValor() {
  const t = tipoDe(st.d.tipo);
  const lim = limiteDispensa(st.d.tipo, st.d.dobro);
  return `
  <h2 class="pergunta">Qual é o valor estimado?</h2>
  <p class="sub" style="margin:0">Valor total da contratação, com base na pesquisa de preços. Para ${esc(t ? t.titulo.toLowerCase() : 'este objeto')}, a dispensa vai até <b class="num">${fmt(lim)}</b>.</p>
  <div class="campo">
    <label class="visualmente-oculto" for="valor">Valor estimado em reais</label>
    <div class="campo-reais"><span>R$</span><input type="text" inputmode="numeric" autocomplete="off" id="valor" data-dinheiro="valor" placeholder="0,00" value="${reaisCampo(st.d.valor)}" data-foco></div>
  </div>
  <div class="campo">
    <label for="soma">Já foi contratado algo do <u>mesmo ramo</u> neste ano, pela sua unidade? Quanto, somando? <span class="mini">(opcional)</span></label>
    <div class="campo-reais medio"><span>R$</span><input type="text" inputmode="numeric" autocomplete="off" id="soma" data-dinheiro="somaAno" placeholder="0,00" value="${reaisCampo(st.d.somaAno)}"></div>
  </div>
  <div class="dica">${ico('info')}<span>A lei soma tudo o que a mesma unidade gestora gasta no ano com objetos do mesmo ramo (art. 75, § 1º). É assim que se evita o <b>fracionamento</b>.</span></div>
  <details class="mais"><summary>Mais opções</summary>
    <label class="check ${st.d.dobro ? 'sel' : ''}" style="margin-top:10px"><input type="checkbox" data-check="dobro" ${st.d.dobro ? 'checked' : ''}>
      <span><b>Consórcio público, ou autarquia/fundação qualificada como agência executiva</b><small>Os limites de dispensa dobram (art. 75, § 2º).</small></span></label>
  </details>`;
}
function passoSituacao() {
  const c = (k, t, s) => `<label class="check ${st.d[k] ? 'sel' : ''}"><input type="checkbox" data-check="${k}" ${st.d[k] ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const forn = [['sim', 'Sim, vários'], ['nao', 'Não, só um'], ['naosei', 'Não sei']].map(([v, n]) => `<button class="${st.d.variosFornecedores === v ? 'sel' : ''}" data-acao="forn" data-v="${v}" aria-pressed="${st.d.variosFornecedores === v}">${n}</button>`).join('');
  return `
  <h2 class="pergunta">Alguma situação especial?</h2>
  <p class="sub" style="margin:0">Marque só o que for verdade <b>e puder ser comprovado</b>. Se nada se aplica, é só seguir.</p>
  <div class="campo estr-pergunta">
    <span class="rotulo">${ico('alvo')} É uma contratação estratégica?</span>
    <p class="mini">Prevista no planejamento da Prefeitura (Plano de Contratações Anual), prioritária ou de grande impacto para o serviço público.</p>
    <div class="seg" role="group" aria-label="É uma contratação estratégica?">${[['sim', 'Sim'], ['nao', 'Não'], ['naosei', 'Não sei']].map(([v, n]) => `<button class="${st.d.estrategica === v ? 'sel' : ''}" data-acao="estrat" data-v="${v}" aria-pressed="${st.d.estrategica === v}">${n}</button>`).join('')}</div>
  </div>
  <div class="campo"><span class="rotulo">Existem vários fornecedores que podem atender?</span><div class="seg" role="group">${forn}</div></div>
  <div class="checks">
    ${c('emergencia', 'Emergência ou calamidade', 'Se não contratar já, há risco a pessoas, serviços, obras ou bens.')}
    ${c('deserta', 'Licitação anterior deserta ou fracassada', 'Feita há menos de 1 ano, sem interessados ou sem propostas válidas.')}
    ${c('exclusivo', 'Fornecedor exclusivo', 'Só uma empresa no mercado pode fornecer, e há documento que prova.')}
    ${st.d.tipo === 'tecnico' ? c('notoria', 'Notória especialização', 'O profissional ou a empresa é reconhecido de forma que torna o trabalho dele o mais adequado.') : ''}
    ${['servico', 'tecnico', 'compra'].includes(st.d.tipo) ? c('credenciamento', 'Contratar vários ao mesmo tempo', 'Interessa contratar todos que cumprirem os requisitos, com preço fixo (credenciamento).') : ''}
  </div>`;
}

/* ================= RESULTADO ================= */
function telaResultado() {
  const d = st.d;
  if (!d.tipo) return telaConsulta();
  const r = analisar(d);
  if (!r.principal) return `<div class="card vazio">${ico('alerta')}<p>Não foi possível chegar a um resultado.</p><button class="btn" data-acao="nova">Nova consulta</button></div>`;
  const P = ROTAS[r.principal.rota];
  const sel = st.rotaSel && ROTAS[st.rotaSel] ? st.rotaSel : r.principal.rota;
  const R = ROTAS[sel];
  const prazo = PRAZOS[P.prazo];
  const t = tipoDe(d.tipo);
  const mostraRegua = d.valor > 0 && !SEM_VALOR_OBRIGATORIO.includes(d.tipo);
  const escala = Math.max(r.limite * 2, r.total * 1.15);
  const feitos = R.passos.filter((_, i) => d.checks[sel + ':' + i]).length;
  const minuta = (d.minutas && d.minutas[sel]) || gerarJustificativa(d, r, sel);
  const abas = [['trajeto', 'Passo a passo', 'rota'], ['riscos', 'Riscos', 'alerta'], ['lei', 'Fundamentos', 'balanca'], ['minuta', 'Minuta', 'doc']];

  return `
  <div class="so-impressao" style="margin-bottom:12px"><b>Rota Certa — Assistente de Contratações · Prefeitura Municipal de Curitiba</b><br>Consulta de ${new Date(d.criada).toLocaleString('pt-BR')}</div>
  <section class="bilhete" data-linha="${P.cor}">
    <div class="kicker">A forma mais compatível com o seu caso</div>
    <h2>${esc(P.nome)}</h2>
    <p class="porque">${esc(r.principal.motivo)}</p>
    <div class="chips">
      <span class="chip">${ico('balanca')}${esc(baseDe(r.principal.rota, d.tipo))}</span>
      <span class="chip">${ico('relogio')}${prazo.min} a ${prazo.max} dias (prazo de referência)</span>
      ${d.estrategica === 'sim' ? `<span class="chip">${ico('alvo')}Contratação estratégica</span>` : ''}
      ${ehLicitacao(r.principal.rota) ? `<span class="chip">${ico('doc')}Edital: mínimo ${r.publicacao.dias} dias úteis (${r.publicacao.ref})</span>` : ''}
    </div>
  </section>

  ${respostaGerente(d)}

  ${r.alertas.map(a => `<div class="alerta ${a[0]}" role="note">${ico(a[0] === 'info' ? 'info' : 'alerta')}<div><b>${esc(a[1])}</b>${esc(a[2])}</div></div>`).join('')}

  ${d.estrategica === 'naosei' ? `<div class="alerta info" role="note">${ico('info')}<div><b>Não sabe se é estratégica?</b>Veja se a contratação está no Plano de Contratações Anual do órgão (art. 12, VII) ou pergunte ao gerente. Se for, o planejamento precisa de mais cuidado.</div></div>` : ''}
  ${d.estrategica === 'sim' ? cartaoEstrategica('Você indicou que é') : ''}

  <div class="res-grade">
    <div class="pilha">
      <div class="card">
        <h2>Sua consulta</h2>
        <dl class="dados">
          <dt>Objeto</dt><dd>${esc(t.titulo)}${d.descricao ? ' — ' + esc(d.descricao) : ''}</dd>
          ${PERGUNTA_COMUM.includes(d.tipo) ? `<dt>Natureza</dt><dd>${d.comum ? 'Comum' : 'Especial'}</dd>` : ''}
          <dt>Valor estimado</dt><dd class="num">${fmt(d.valor)}</dd>
          <dt>Estratégica</dt><dd>${({ sim: 'Sim', nao: 'Não', naosei: 'Não sei' })[d.estrategica] || 'Não informado'}</dd>
          ${d.somaAno ? `<dt>Já gasto no ano</dt><dd class="num">${fmt(d.somaAno)}</dd>` : ''}
          <dt>Limite de dispensa</dt><dd class="num">${fmt(r.limite)}</dd>
        </dl>
        ${mostraRegua ? `
        <div class="regua" style="--lim:${(r.limite / escala * 100).toFixed(2)}%;--pos:${Math.min(98, Math.max(2, r.total / escala * 100)).toFixed(2)}%" role="img" aria-label="${r.total <= r.limite ? 'Dentro' : 'Acima'} do limite de dispensa">
          <div class="trilho"><span class="marca-lim"></span><span class="voce"></span></div>
          <div class="rot"><span><span class="bolinha" data-linha="dispensa"></span>Dispensa até ${fmt(r.limite)}</span><span><span class="bolinha" data-linha="pregao"></span>Licitação acima</span></div>
        </div>` : ''}
        <div class="acoes nao-imprimir"><button class="btn sec" data-acao="editar">${ico('lapis')} Ajustar respostas</button></div>
      </div>
      <div class="card outras-card">
        <h2>Compatibilidade de cada forma</h2>
        <p class="sub" style="margin-top:-6px">Todas as possibilidades da lei para o seu caso. Toque em uma para ver o passo a passo e os fundamentos.</p>
        <div class="outras">${r.opcoes.filter(o => o.status !== 'naocabe').map(cartaoOpcao(sel)).join('')}</div>
        <h3 class="titulo-sec" style="font-size:16px;margin:20px 0 4px">Não compatíveis — e por quê</h3>
        <p class="mini" style="margin:0 0 10px">O requisito que o seu caso não atende, com a base legal.</p>
        <div class="outras">${r.opcoes.filter(o => o.status === 'naocabe').map(cartaoOpcao(sel)).join('')}</div>
      </div>
      ${cartaoEnvio(d)}
    </div>

    <div class="card" data-linha="${R.cor}">
      <h2 style="display:flex;gap:10px;align-items:center"><span class="bolinha"></span>${esc(R.nome)}</h2>
      <p class="sub" style="margin-top:-4px">${esc(R.resumo)}</p>
      <div class="abas" role="tablist">
        ${abas.map(([k, n, i]) => `<button role="tab" aria-selected="${st.aba === k}" data-acao="aba" data-v="${k}">${ico(i)}${n}</button>`).join('')}
      </div>

      <div class="painel" ${st.aba === 'trajeto' ? '' : 'hidden'}>
        <div class="progresso-trajeto"><span class="num">${feitos} de ${R.passos.length} etapas</span><span class="barra-p"><i style="width:${(feitos / R.passos.length * 100).toFixed(0)}%"></i></span></div>
        <ol class="trajeto">${R.passos.map((p, i) => {
          const ok = !!d.checks[sel + ':' + i];
          return `<li class="${ok ? 'ok' : ''}"><label><input type="checkbox" data-passo="${sel}:${i}" ${ok ? 'checked' : ''} aria-label="Marcar etapa ${i + 1} como feita">${ico('ok')}</label>
            <div><div class="t">${i + 1}. ${esc(p[0])}</div><div class="d">${esc(p[1])}</div><span class="ref">${esc(p[2])}</span></div></li>`;
        }).join('')}</ol>
        ${R.extras.length ? `<h3 class="titulo-sec" style="font-size:16px;margin-top:6px">Boas práticas</h3>${R.extras.map(x => `<div class="bloco lei"><b>${ico('ok')}${esc(x[0])}</b>${esc(x[1])} <span class="ref">${esc(x[2])}</span></div>`).join('')}` : ''}
      </div>

      <div class="painel" ${st.aba === 'riscos' ? '' : 'hidden'}>
        <p class="sub">Não é opinião: são os riscos previstos para esta forma de contratação.</p>
        ${R.riscos.map(x => `<div class="bloco risco"><b>${ico('alerta')}${esc(x[0])}</b>${esc(x[1])} <span class="ref">${esc(x[2])}</span></div>`).join('')}
      </div>

      <div class="painel" ${st.aba === 'lei' ? '' : 'hidden'}>
        ${(() => { const o = r.opcoes.find(x => x.rota === sel); return o ? `<div class="alerta ${o.status === 'naocabe' ? 'perigo' : 'info'}" style="margin:0 0 10px">${ico(o.status === 'naocabe' ? 'x' : 'ok')}<div><b>${o.status === 'naocabe' ? 'Não é compatível com o seu caso. Por quê?' : o.status === 'recomendado' ? 'É a forma mais compatível com o seu caso.' : 'É compatível com o seu caso.'}</b>${esc(o.motivo)} <span class="ref">${esc(o.ref)}</span></div></div>` : ''; })()}
        <div class="bloco lei"><b>${ico('balanca')}Base legal</b>${esc(baseDe(sel, d.tipo))}</div>
        ${R.juris.map(x => `<div class="bloco lei"><b>${ico('livro')}${esc(x[0])}</b>${esc(x[1])}</div>`).join('') || '<p class="sub">Sem jurisprudência específica cadastrada para esta hipótese.</p>'}
        <p class="mini">Confira sempre o texto atualizado da Lei 14.133/2021 e as orientações do TCU e do TCE-PR.</p>
      </div>

      <div class="painel" ${st.aba === 'minuta' ? '' : 'hidden'}>
        <p class="sub">Texto-base para o processo. Complete os trechos entre <b>[colchetes]</b> e revise com a área jurídica.</p>
        <label class="visualmente-oculto" for="minuta">Minuta de justificativa</label>
        <textarea class="minuta nao-imprimir" id="minuta" data-minuta="${sel}" spellcheck="true">${esc(minuta)}</textarea>
        <div class="so-impressao" style="white-space:pre-wrap">${esc(minuta)}</div>
        <div class="acoes nao-imprimir" style="margin-top:12px">
          <button class="btn" data-acao="copiarMinuta">${ico('copiar')} Copiar minuta</button>
          ${d.minutas && d.minutas[sel] ? `<button class="btn sec" data-acao="refazerMinuta">Gerar de novo</button>` : ''}
        </div>
      </div>
    </div>
  </div>

  <div class="acoes">
    <button class="btn acao" data-acao="imprimir">${ico('imprimir')} Imprimir / PDF</button>
    <button class="btn sec" data-acao="partilhar">${ico('partilhar')} Compartilhar</button>
    <button class="btn sec" data-acao="nova">${ico('mais')} Nova consulta</button>
  </div>
  <p class="aviso-legal">Ferramenta de apoio à decisão. Não substitui a análise da área de compras nem o parecer jurídico (art. 53 da Lei 14.133/2021).</p>`;
}

const cartaoOpcao = sel => o => `
  <button class="outra ${o.status} ${o.rota === sel ? 'ativa' : ''}" data-linha="${ROTAS[o.rota].cor}" data-acao="rota" data-v="${o.rota}" aria-pressed="${o.rota === sel}">
    <span class="bolinha"></span>
    <span class="txt"><b>${esc(ROTAS[o.rota].curto)}</b><p>${o.status === 'naocabe' ? '<b class="porque-nao">Por quê:</b> ' : ''}${esc(o.motivo)}</p><span class="ref">${esc(o.ref)}</span></span>
    ${pill(o.status)}
  </button>`;

function resumoTexto() {
  const d = st.d, r = analisar(d), P = ROTAS[r.principal.rota], pr = PRAZOS[P.prazo];
  return [
    'ROTA CERTA — Assistente de Contratações · Prefeitura de Curitiba',
    `Objeto: ${tipoDe(d.tipo).titulo}${d.descricao ? ' — ' + d.descricao : ''}`,
    `Valor estimado: ${fmt(d.valor)}${d.somaAno ? ` (já gasto no ano com o mesmo ramo: ${fmt(d.somaAno)})` : ''}`,
    `Contratação estratégica: ${({ sim: 'sim', nao: 'não', naosei: 'não sabe' })[d.estrategica] || 'não informado'}`,
    '',
    `Forma mais compatível: ${P.nome}`,
    `Por quê: ${r.principal.motivo}`,
    `Base legal: ${baseDe(r.principal.rota, d.tipo)}`,
    `Prazo de referência: ${pr.min} a ${pr.max} dias`,
    ...r.alertas.map(a => `Atenção — ${a[1]}: ${a[2]}`),
    ...(d.estrategica === 'sim' ? ['', `${ESTRATEGICA.titulo} — pontos de atenção:`, ...ESTRATEGICA.pontos.map(p => `• ${p[0]}: ${p[1]} (${p[2]})`)] : []),
    '',
    'Também compatíveis:',
    ...(r.opcoes.some(o => o.status === 'possivel')
      ? r.opcoes.filter(o => o.status === 'possivel').map(o => `• ${ROTAS[o.rota].curto}: ${o.motivo} (${o.ref})`)
      : ['• Nenhuma outra.']),
    '',
    'Não compatíveis — por quê:',
    ...r.opcoes.filter(o => o.status === 'naocabe').map(o => `• ${ROTAS[o.rota].curto}: ${o.motivo} (${o.ref})`),
    '',
    'Passo a passo:',
    ...P.passos.map((p, i) => `${i + 1}. ${p[0]} (${p[2]})`),
    '',
    'Ferramenta de apoio. Não substitui o parecer jurídico (art. 53).'
  ].join('\n');
}

/* ================= CONTRATAÇÃO ESTRATÉGICA ================= */
function cartaoEstrategica(kicker) {
  const E = ESTRATEGICA;
  return `
  <section class="card estrategica">
    <div class="estr-cab"><span class="estr-ic">${ico('alvo')}</span><div><div class="kicker">${esc(kicker)}</div><h2>${esc(E.titulo)}</h2></div></div>
    ${E.texto ? `<p class="sub">${esc(E.texto)}</p>` : ''}
    ${E.pontos.length ? `<ol class="estr-pontos">${E.pontos.map(p => `<li><b>${esc(p[0])}</b><span>${esc(p[1])}</span>${p[2] ? `<span class="ref">${esc(p[2])}</span>` : ''}</li>`).join('')}</ol>` : ''}
  </section>`;
}

/* ================= CONSULTA PARA OBSERVAÇÃO (opcional) ================= */
function respostaGerente(d) {
  const e = d.enviada;
  if (!e || !e.resposta) return '';
  if (!e.lida) { e.lida = true; setTimeout(() => salvarHist(d)); }
  return `<section class="obs-gerente" aria-label="Observação do gerente">
    <span class="obs-ic">${ico('chat')}</span>
    <div><div class="kicker">Observação do gerente${e.respondida_em ? ' · ' + esc(dataHora(e.respondida_em)) : ''}</div><p>${quebras(e.resposta)}</p></div>
  </section>`;
}
function cartaoEnvio(d) {
  if (!API_URL) return '';
  const e = d.enviada;
  if (e) return `
    <div class="card envio-card nao-imprimir">
      <h2>${ico(e.resposta ? 'chat' : 'enviar')} ${e.resposta ? 'Observação recebida' : 'Enviada para observação'}</h2>
      <p class="sub">${e.resposta ? 'O gerente respondeu: a observação está no topo desta página.' : `Enviada em ${esc(dataHora(e.em))}. Quando o gerente responder, a observação aparece aqui e em <b>Minhas consultas</b>.`}</p>
      <button class="btn sec" data-acao="enviarGerente">${ico('enviar')} Enviar de novo</button>
    </div>`;
  return `
    <div class="card envio-card nao-imprimir">
      <h2>${ico('chat')} Quer a observação do gerente?</h2>
      <p class="sub">Opcional. A consulta acima já está completa. Se quiser que o gerente analise o seu caso, envie para observação: a resposta chega aqui mesmo, no Rota Certa.</p>
      <button class="btn sec" data-acao="enviarGerente">${ico('enviar')} Enviar consulta para observação</button>
    </div>`;
}
function abrirEnvio() {
  let r = {};
  try { r = JSON.parse(localStorage.getItem(CHAVE_REMETENTE)) || {}; } catch (e) {}
  modal(`
    <form id="fEnvio" class="form-envio">
      <h3>${ico('enviar')} Enviar consulta para observação</h3>
      <p class="sub">O gerente recebe esta consulta completa, com o resultado, e responde pelo próprio Rota Certa.</p>
      <div class="campo"><label for="eNome">Seu nome</label><input type="text" id="eNome" name="nome" maxlength="120" autocomplete="name" required value="${esc(r.nome || '')}"></div>
      <div class="campo"><label for="eSetor">Secretaria ou setor</label><input type="text" id="eSetor" name="setor" maxlength="160" autocomplete="organization" value="${esc(r.setor || '')}" placeholder="Ex.: SMAP · Departamento de Compras"></div>
      <div class="campo"><label for="eContato">E-mail ou telefone <span class="mini">(opcional)</span></label><input type="text" id="eContato" name="contato" maxlength="160" autocomplete="email" value="${esc(r.contato || '')}"></div>
      <div class="campo"><label for="eMsg">O que você quer que o gerente observe? <span class="mini">(opcional)</span></label><textarea id="eMsg" name="mensagem" rows="3" maxlength="3000" placeholder="Ex.: Já existe ata de registro de preços para isso? O prazo cabe até março?"></textarea></div>
      <div class="acoes"><button type="button" class="btn sec" data-acao="fecharModal">Cancelar</button><button type="submit" class="btn acao" id="eEnviar">${ico('enviar')} Enviar</button></div>
    </form>`);
  const n = $('#eNome'); (n.value ? $('#eMsg') : n).focus();
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'fEnvio') return;
  e.preventDefault();
  const f = e.target, b = $('#eEnviar');
  const rem = { nome: f.nome.value.trim(), setor: f.setor.value.trim(), contato: f.contato.value.trim() };
  if (!rem.nome) { f.nome.focus(); return; }
  try { localStorage.setItem(CHAVE_REMETENTE, JSON.stringify(rem)); } catch (x) {}
  const d = st.d, r = analisar(d);
  const marcadas = [['emergencia', 'Emergência'], ['deserta', 'Licitação deserta ou fracassada'], ['exclusivo', 'Fornecedor exclusivo'], ['notoria', 'Notória especialização'], ['credenciamento', 'Credenciamento']].filter(([k]) => d[k]).map(x => x[1]);
  marcadas.push('Vários fornecedores: ' + ({ sim: 'sim', nao: 'não, só um', naosei: 'não sabe' })[d.variosFornecedores]);
  b.disabled = true; b.textContent = 'Enviando…';
  try {
    const j = await api('enviarSituacao', { dados: Object.assign({}, rem, {
      mensagem: f.mensagem.value.trim(),
      objeto: tipoDe(d.tipo).titulo, descricao: d.descricao,
      natureza: PERGUNTA_COMUM.includes(d.tipo) ? (d.comum ? 'Comum' : 'Especial') : '—',
      valor: d.valor, soma_ano: d.somaAno,
      estrategica: ({ sim: 'Sim', nao: 'Não', naosei: 'Não sabe' })[d.estrategica] || 'Não informado',
      situacoes: marcadas.join(' · '),
      forma_recomendada: ROTAS[r.principal.rota].nome,
      resumo: resumoTexto()
    }) });
    d.enviada = { id: j.id, em: new Date().toISOString(), status: 'nova', resposta: '' };
    salvarHist(d); fecharModal(); render();
    toast('Consulta enviada para observação. A resposta aparece aqui no app.', null, null, 5000);
  } catch (err) {
    b.disabled = false; b.innerHTML = `${ico('enviar')} Tentar de novo`;
    toast(err.message, null, null, 6000);
  }
});

function abrirConsulta(id) {
  const x = historico().find(h => h.id === id);
  if (!x) return;
  st.d = Object.assign(novaConsulta(), x); st.rotaSel = null; st.aba = 'trajeto';
  ir('resultado');
}

/* busca as observações do gerente das consultas enviadas por este aparelho */
async function atualizarRespostas() {
  if (!API_URL) return;
  const ids = historico().filter(x => x.enviada && x.enviada.id).map(x => x.enviada.id);
  if (!ids.length) return;
  let j;
  try { j = await api('respostas', { ids }); } catch (e) { return; }
  const h = historico(), novas = [];
  let mudou = false;
  (j.respostas || []).forEach(r => {
    const x = h.find(y => y.enviada && y.enviada.id === r.id);
    if (!x) return;
    const resp = String(r.resposta || ''), antes = x.enviada.resposta || '';
    if (resp === antes && x.enviada.status === r.status) return;
    mudou = true;
    Object.assign(x.enviada, { status: r.status, resposta: resp, respondida_em: r.respondida_em || '' });
    if (resp && resp !== antes) { x.enviada.lida = false; novas.push(x); }
  });
  if (!mudou) return;
  gravarHist(h);
  const atual = h.find(y => y.id === st.d.id);
  if (atual && atual.enviada) st.d.enviada = atual.enviada;
  if (novas.length) toast(novas.length > 1 ? `O gerente respondeu ${novas.length} consultas suas.` : 'O gerente respondeu a sua consulta.', 'Ver', () => abrirConsulta(novas[0].id), 10000);
  if (['historico', 'resultado'].includes(st.tela) && !document.activeElement.matches('textarea, input')) render();
}

/* ================= SIMULADOR ================= */
function telaSimulador() {
  const s = st.sim;
  const lim = limiteDispensa(s.tipo, false);
  const max = Math.ceil(Math.max(lim * 3, 200000) / 1000) * 1000;
  return `
  <div class="titulo-pag"><div><h2>Simulador</h2><p class="sub" style="margin:4px 0 0">Mexa no valor e veja na hora qual rota a lei permite. Nada fica salvo.</p></div></div>
  <div class="sim-grade">
    <div class="card">
      <div class="campo" style="margin-top:0"><label for="simTipo">Tipo de contratação</label>
        <select id="simTipo" data-sim="tipo">${TIPOS_OBJETO.filter(t => !SEM_VALOR_OBRIGATORIO.includes(t.id)).map(t => `<option value="${t.id}" ${s.tipo === t.id ? 'selected' : ''}>${esc(t.titulo)}</option>`).join('')}</select>
      </div>
      ${PERGUNTA_COMUM.includes(s.tipo) ? `<div class="campo"><span class="rotulo">Natureza</span><div class="seg" role="group">
        <button class="${s.comum ? 'sel' : ''}" data-acao="simComum" data-v="1" aria-pressed="${s.comum}">Comum</button>
        <button class="${!s.comum ? 'sel' : ''}" data-acao="simComum" data-v="0" aria-pressed="${!s.comum}">Especial</button></div></div>` : ''}
      <div class="campo"><label for="simRange">Valor estimado</label>
        <div class="sim-valor" id="simValorTxt">${fmt(s.valor)}</div>
        <input type="range" id="simRange" min="0" max="${max}" step="500" value="${Math.min(s.valor, max)}" data-sim="valor" aria-label="Valor estimado">
        <div class="campo-reais medio"><span>R$</span><input type="text" inputmode="numeric" autocomplete="off" data-sim-dinheiro value="${reaisCampo(s.valor)}" placeholder="Digite um valor" aria-label="Digite o valor"></div>
      </div>
    </div>
    <div class="card" id="simSaida" aria-live="polite">${simSaida()}</div>
  </div>`;
}
function simSaida() {
  const s = st.sim;
  const r = analisar({ tipo: s.tipo, comum: s.comum, valor: s.valor, somaAno: 0, variosFornecedores: 'sim' });
  const P = ROTAS[r.principal.rota], pr = PRAZOS[P.prazo];
  const escala = Math.max(r.limite * 2, s.valor * 1.15);
  const falta = r.limite - s.valor;
  return `
  <div class="bilhete" data-linha="${P.cor}" style="box-shadow:none">
    <div class="kicker">Rota</div><h2 style="font-size:26px">${esc(P.nome)}</h2>
    <p class="porque" style="font-size:15px">${esc(baseDe(r.principal.rota, s.tipo))}</p>
  </div>
  <div class="regua" style="--lim:${(r.limite / escala * 100).toFixed(2)}%;--pos:${Math.min(98, Math.max(2, s.valor / escala * 100)).toFixed(2)}%">
    <div class="trilho"><span class="marca-lim"></span><span class="voce"></span></div>
    <div class="rot"><span><span class="bolinha" data-linha="dispensa"></span>Dispensa até ${fmt(r.limite)}</span><span><span class="bolinha" data-linha="pregao"></span>Licitação</span></div>
  </div>
  <div class="kpis">
    <div class="kpi"><span class="mini">Prazo de referência</span><b>${pr.min}–${pr.max} dias</b></div>
    <div class="kpi"><span class="mini">${ehLicitacao(r.principal.rota) ? 'Edital publicado' : 'Aviso de dispensa'}</span><b>${ehLicitacao(r.principal.rota) ? `${r.publicacao.dias} dias úteis` : '3 dias úteis'}</b></div>
    <div class="kpi"><span class="mini">${falta >= 0 ? 'Margem até o limite' : 'Acima do limite'}</span><b>${fmt(Math.abs(falta))}</b></div>
  </div>
  <div class="acoes"><button class="btn sec" data-acao="simParaConsulta">Consulta completa com estes dados ${ico('seta')}</button></div>`;
}

/* ================= GUIA ================= */
function telaGuia() {
  const lin = (txt, v, ref) => `<tr><td>${txt}</td><td class="valor">${fmt(v)}</td><td><span class="ref">${ref}</span></td></tr>`;
  return `
  <div class="titulo-pag"><div><h2>Guia rápido</h2><p class="sub" style="margin:4px 0 0">O essencial da Lei 14.133/2021 para o dia a dia.</p></div></div>
  <div class="pilha">
    <div class="card">
      <h2>Valores de ${LIMITES.ano}</h2>
      <p class="mini" style="margin-top:-6px">${esc(LIMITES.fonte)}</p>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>O quê</th><th>Valor</th><th>Lei</th></tr></thead>
        <tbody>
        ${lin('Dispensa: compras e outros serviços', LIMITES.dispensaComprasServ, 'art. 75, II')}
        ${lin('Dispensa: obras, serviços de engenharia e manutenção de veículos', LIMITES.dispensaObrasEng, 'art. 75, I')}
        ${lin('Manutenção de veículos que não entra na soma do ano', LIMITES.manutVeiculosForaSoma, 'art. 75, § 7º')}
        ${lin('Contrato verbal: pequenas compras de pronto pagamento', LIMITES.prontoPagamento, 'art. 95, § 2º')}
        ${lin('Serviço técnico intelectual: técnica e preço obrigatória acima de', LIMITES.tecnicaPreco, 'art. 37, § 2º')}
        ${lin('Contratação de grande vulto', LIMITES.grandeVulto, 'art. 6º, XXII')}
        </tbody>
      </table></div>
    </div>
    <div class="card">
      <h2>Como o Rota Certa decide</h2>
      <ol class="passos-decisao">
        <li><span><b>Regra geral: licitar.</b> Pregão para bens e serviços comuns; concorrência para obras e objetos especiais.</span></li>
        <li><span><b>Dispensa por valor</b> quando o valor, somado ao que já foi gasto no ano com o mesmo ramo, cabe no limite.</span></li>
        <li><span><b>Inexigibilidade</b> quando a competição é inviável: exclusivo, artista, notória especialização, imóvel específico ou credenciamento.</span></li>
        <li><span><b>Outras dispensas</b> em situações especiais: emergência, licitação deserta ou fracassada.</span></li>
        <li><span>Classifica <b>todas as formas</b> como <b>mais compatível</b>, <b>compatível</b> ou <b>não compatível</b>, sempre com o porquê e a base legal. A mais compatível é a mais simples e rápida entre as que a lei permite.</span></li>
      </ol>
    </div>
    <div class="card">
      <h2>As formas de contratar</h2>
      ${Object.entries(ROTAS).map(([k, R]) => `<div class="bloco" id="rota-${k}" data-linha="${R.cor}" style="border-left:5px solid var(--lc)"><b><span class="bolinha"></span>${esc(R.nome)}</b>${esc(R.resumo)}<br><span class="ref">${esc(R.base)}</span> <span class="mini">· ${PRAZOS[R.prazo].min}–${PRAZOS[R.prazo].max} dias (referência)</span></div>`).join('')}
      <p class="mini" style="margin-bottom:0">${ico('relogio')} Os prazos são <b>referências</b> da rotina da Prefeitura, do início do processo à contratação. A lei não fixa esses prazos; o gerente os ajusta conforme a realidade.</p>
    </div>
    ${cartaoEstrategica('Quando a contratação é')}
    <div class="card">
      <h2>Glossário</h2>
      <dl class="glossario">${GLOSSARIO.map(g => `<dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd>`).join('')}</dl>
    </div>
  </div>
  <p class="aviso-legal">Ferramenta de apoio à decisão. Não substitui a análise da área de compras nem o parecer jurídico (art. 53 da Lei 14.133/2021).</p>`;
}

/* ================= HISTÓRICO ================= */
function telaHistorico() {
  const h = historico();
  return `
  <div class="titulo-pag"><div><h2>Minhas consultas</h2><p class="sub" style="margin:4px 0 0">Ficam guardadas só neste aparelho, com as etapas marcadas.</p></div>
    <button class="btn acao" data-acao="nova">${ico('mais')} Nova consulta</button></div>
  ${h.length ? h.map(x => {
    let P = null;
    try { P = ROTAS[analisar(x).principal.rota]; } catch (e) {}
    const t = tipoDe(x.tipo);
    return `<div class="hist" data-linha="${P ? P.cor : 'dispensa'}">
      <div class="txt"><span class="bolinha"></span><div><b>${t ? esc(t.titulo) : ''}${x.descricao ? ' — ' + esc(x.descricao) : ''}</b>
      <span class="mini num">${fmt(x.valor)} · ${P ? esc(P.curto) : ''} · ${new Date(x.criada).toLocaleDateString('pt-BR')}</span>
      ${x.enviada ? (x.enviada.resposta ? `<span class="pill ${x.enviada.lida ? 'st-respondida' : 'st-nova'}">${ico('chat')}${x.enviada.lida ? 'Observação do gerente' : 'Nova observação do gerente'}</span>` : `<span class="pill st-vista">${ico('enviar')}Enviada para observação</span>`) : ''}</div></div>
      <div style="display:flex;gap:8px"><button class="btn sec" data-acao="abrirHist" data-v="${esc(x.id)}">Abrir</button>
      <button class="btn sec" data-acao="apagarHist" data-v="${esc(x.id)}" aria-label="Apagar consulta">${ico('lixo')}</button></div></div>`;
  }).join('') : `<div class="card vazio">${ico('relogio')}<p>Nenhuma consulta ainda.</p><button class="btn acao" data-acao="nova">${ico('rota')} Fazer a primeira</button></div>`}`;
}

/* ================= EVENTOS ================= */
document.addEventListener('click', e => {
  const tb = e.target.closest('[data-tela], [data-tela-ir]');
  if (tb) { const t = tb.dataset.tela || tb.dataset.telaIr; if (t === 'consulta' && st.tela !== 'consulta') st.passo = 0; return ir(t); }
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const v = el.dataset.v;
  switch (el.dataset.acao) {
    case 'nova': Object.assign(st, { d: novaConsulta(), passo: 0, rotaSel: null, aba: 'trajeto' }); ir('consulta'); break;
    case 'tipo':
      st.d.tipo = v;
      if (!PERGUNTA_COMUM.includes(v)) st.d.comum = true;
      if (v !== 'tecnico') st.d.notoria = false;
      if (!['servico', 'tecnico', 'compra'].includes(v)) st.d.credenciamento = false;
      render(); break;
    case 'comum': st.d.comum = v === 'true'; render(); break;
    case 'forn': st.d.variosFornecedores = v; render(); break;
    case 'estrat': st.d.estrategica = st.d.estrategica === v ? '' : v; render(); break;
    case 'enviarGerente': abrirEnvio(); break;
    case 'avancar': st.passo++; render(true); break;
    case 'voltar': st.passo = Math.max(0, st.passo - 1); render(true); break;
    case 'ver':
      if (!st.d.valor && !SEM_VALOR_OBRIGATORIO.includes(st.d.tipo)) { st.passo = passosConsulta().indexOf('valor'); render(); toast('Informe o valor estimado para continuar.'); return; }
      st.rotaSel = null; st.aba = 'trajeto'; salvarHist(st.d); ir('resultado'); break;
    case 'editar': st.passo = 0; ir('consulta'); break;
    case 'rota': st.rotaSel = v; render(); break;
    case 'aba': st.aba = v; render(); break;
    case 'imprimir':
      if (window.self !== window.top && !NO_GOOGLE) { toast('Para imprimir ou salvar em PDF, abra o app instalado ou direto no navegador.'); break; }
      window.print(); break;
    case 'partilhar': {
      const txt = resumoTexto();
      const copiaResumo = () => copiar(txt, 'Resumo copiado. É só colar no e-mail, no chat ou no processo.');
      if (navigator.share) navigator.share({ title: 'Rota Certa — consulta', text: txt }).catch(e => { if (!e || e.name !== 'AbortError') copiaResumo(); });
      else copiaResumo();
      break;
    }
    case 'copiarMinuta': copiar($('#minuta').value, 'Minuta copiada. Cole no processo e complete os [colchetes].'); break;
    case 'refazerMinuta': delete st.d.minutas[st.rotaSel || analisar(st.d).principal.rota]; salvarHist(st.d); render(); break;
    case 'abrirHist': abrirConsulta(v); break;
    case 'apagarHist': {
      const x = historico().find(h => h.id === v); if (!x) break;
      const t = tipoDe(x.tipo);
      modal(`<h3>${ico('alerta')} Apagar esta consulta?</h3>
        <p><b>${t ? esc(t.titulo) : ''}${x.descricao ? ' — ' + esc(x.descricao) : ''}</b> · ${fmt(x.valor)}</p>
        <p class="sub">As etapas marcadas e a minuta editada também serão apagadas deste aparelho.</p>
        <div class="acoes"><button class="btn sec" data-acao="fecharModal">Cancelar</button><button class="btn perigo" data-acao="confirmaApagar" data-v="${esc(v)}">${ico('lixo')} Apagar</button></div>`, 'perigo');
      break;
    }
    case 'confirmaApagar': {
      const antes = historico();
      const x = antes.find(h => h.id === v);
      gravarHist(antes.filter(h => h.id !== v)); fecharModal(); render();
      toast('Consulta apagada.', 'Desfazer', () => { gravarHist([x, ...historico()].sort((a, b) => b.criada.localeCompare(a.criada))); render(); }, 6000);
      break;
    }
    case 'simComum': st.sim.comum = v === '1'; render(); break;
    case 'simParaConsulta':
      st.d = Object.assign(novaConsulta(), { tipo: st.sim.tipo, comum: st.sim.comum, valor: st.sim.valor });
      st.passo = passosConsulta().indexOf('valor'); ir('consulta'); break;
    case 'rapGrupo': st.rapida.grupo = v; render(); break;
    case 'rapCompleta': {
      st.d = Object.assign(novaConsulta(), { valor: st.rapida.valor });
      st.passo = 0; st.rotaSel = null; ir('consulta'); break;
    }
    case 'verLinha': ir('guia', { ancora: 'rota-' + v }); break;
    case 'fecharModal':
      /* clique no fundo escuro fecha; clique dentro da caixa (fora de um botão) não */
      if (el.classList.contains('modal-fundo') && e.target !== el) return;
      fecharModal(); break;
    case 'instalar': instalar(); break;
    case 'tema': alternarTema(); break;
  }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.campo) st.d[el.dataset.campo] = el.value;
  if (el.dataset.dinheiro) st.d[el.dataset.dinheiro] = mascaraReais(el);
  if (el.hasAttribute('data-rapida')) { st.rapida.valor = mascaraReais(el); $('#rapResp').innerHTML = respostaRapida(); }
  if (el.dataset.sim === 'valor') { st.sim.valor = Number(el.value); atualizarSim(true); }
  if (el.hasAttribute('data-sim-dinheiro')) { st.sim.valor = mascaraReais(el); atualizarSim(false); }
  if (el.dataset.minuta) { st.d.minutas = st.d.minutas || {}; st.d.minutas[el.dataset.minuta] = el.value; clearTimeout(el._t); el._t = setTimeout(() => salvarHist(st.d), 500); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.check) { st.d[el.dataset.check] = el.checked; render(); }
  if (el.dataset.passo) { st.d.checks[el.dataset.passo] = el.checked; salvarHist(st.d); const y = scrollY; render(); scrollTo(0, y); }
  if (el.dataset.sim === 'tipo') { st.sim.tipo = el.value; render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && st.tela === 'consulta' && e.target.tagName === 'INPUT' && e.target.type === 'text') {
    e.preventDefault();
    const b = main.querySelector('[data-acao="avancar"], [data-acao="ver"]');
    if (b && !b.disabled) b.click();
  }
  if (e.key === 'Escape') fecharModal();
});
function atualizarSim(doRange) {
  $('#simValorTxt').textContent = fmt(st.sim.valor);
  if (doRange) { const c = main.querySelector('[data-sim-dinheiro]'); if (c) c.value = reaisCampo(st.sim.valor); }
  else { const r = $('#simRange'); if (r) r.value = st.sim.valor; }
  $('#simSaida').innerHTML = simSaida();
}

/* largura real da tela (sem a barra de rolagem), para a faixa azul ir de ponta a ponta sem sobrar */
const ajustaLargura = () => document.documentElement.style.setProperty('--vw', document.documentElement.clientWidth + 'px');
ajustaLargura();
addEventListener('resize', ajustaLargura);
if ('ResizeObserver' in window) new ResizeObserver(ajustaLargura).observe(document.body);

/* ================= TEMA ================= */
const temaEscuroAtivo = () => document.documentElement.dataset.tema ? document.documentElement.dataset.tema === 'escuro' : matchMedia('(prefers-color-scheme: dark)').matches;
function pintarBotaoTema() {
  const escuro = temaEscuroAtivo();
  $('#btnTema').innerHTML = ico(escuro ? 'sol' : 'lua');
  $('#btnTema').setAttribute('aria-label', escuro ? 'Usar tema claro' : 'Usar tema escuro');
  document.querySelector('meta[name=theme-color]').content = escuro ? '#101a2e' : '#ffffff';
}
function alternarTema() {
  const novo = temaEscuroAtivo() ? 'claro' : 'escuro';
  document.documentElement.dataset.tema = novo;
  try { localStorage.setItem(CHAVE_TEMA, novo); } catch (e) {}
  pintarBotaoTema();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', pintarBotaoTema);
pintarBotaoTema();

/* ================= INSTALAR / OFFLINE / ATUALIZAÇÃO ================= */
let pedidoInstalar = null;
/* aberto pelo app instalado? (PWA, atalho do PC com --app, APK Android, perfil do iPhone) */
const abertoPeloApp = (() => {
  const marca = new URLSearchParams(location.search).has('app') || document.referrer.startsWith('android-app://');
  if (marca && history.replaceState) history.replaceState(history.state, '', location.pathname + location.hash);
  try { if (marca) sessionStorage.setItem('rc-app', '1'); return marca || sessionStorage.getItem('rc-app') === '1'; }
  catch (e) { return marca; }
})();
const standalone = () => abertoPeloApp || navigator.standalone === true
  || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode: ${m})`).matches)
  || (window.locationbar && window.locationbar.visible === false);
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const btnInst = $('#btnInstalar');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; if (!standalone()) btnInst.hidden = false; });
addEventListener('appinstalled', () => { btnInst.hidden = true; toast('App instalado! Procure o ícone "Rota Certa".'); });
const ehAndroid = /android/i.test(navigator.userAgent);
/* o botão "Instalar app" fica sempre visível no site; some só quando já está instalado */
if (!standalone()) btnInst.hidden = false;
function instalar() {
  if (pedidoInstalar) { pedidoInstalar.prompt(); pedidoInstalar.userChoice.finally(() => { pedidoInstalar = null; }); return; }
  const passos = ehIOS
    ? `<h3>${ico('baixar')} Colocar no iPhone ou iPad</h3><ol><li>Abra o link do Rota Certa no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>`
    : ehAndroid
    ? `<h3>${ico('baixar')} Instalar no Android</h3><p><a class="btn" href="downloads/Rota-Certa-Android.apk" download>${ico('baixar')} Baixar o app (APK)</a></p><ol><li>Toque em <b>Baixar o app</b> e abra o arquivo baixado.</li><li>Se o Android pedir, permita <b>instalar apps desta fonte</b>.</li><li>Toque em <b>Instalar</b>. O Rota Certa funciona com e sem internet.</li></ol><p class="mini">Se você tinha a versão antiga do app, desinstale-a antes.</p>`
    : NO_GOOGLE
    ? `<h3>${ico('baixar')} Colocar no computador</h3><ol><li><b>Chrome:</b> menu <b>⋮</b> → <b>Transmitir, salvar e compartilhar</b> → <b>Criar atalho</b> → marque <b>Abrir como janela</b> → <b>Criar</b>.</li><li><b>Edge:</b> menu <b>⋯</b> → <b>Aplicativos</b> → <b>Instalar este site como um aplicativo</b>.</li></ol><p class="mini">Aparece um ícone na área de trabalho e o Rota Certa abre na própria janela.</p>`
    : `<h3>${ico('baixar')} Instalar no computador</h3><ol><li><b>Chrome:</b> clique no ícone de instalar no fim da barra de endereço, ou menu <b>⋮</b> → <b>Transmitir, salvar e compartilhar</b> → <b>Instalar página como app</b>.</li><li><b>Edge:</b> menu <b>⋯</b> → <b>Aplicativos</b> → <b>Instalar este site como um aplicativo</b>.</li><li><b>Firefox ou outro navegador:</b> abra o endereço no Chrome ou no Edge para instalar.</li></ol><p><a class="btn sec" href="downloads/Instalar-Rota-Certa-PC.exe" download>${ico('baixar')} Baixar instalador para Windows</a></p><p class="mini">Aparece um ícone na área de trabalho e no menu Iniciar, e o Rota Certa abre na própria janela.</p>`;
  modal(`${passos}<p class="mini">Quando sair uma versão nova, ela aparece sozinha da próxima vez que abrir. Não precisa instalar de novo.</p>
    <div class="acoes"><button class="btn" data-acao="fecharModal">Entendi</button></div>`);
}

function rede() { document.body.classList.toggle('offline', !navigator.onLine); }
addEventListener('online', rede); addEventListener('offline', rede); rede();

$('#brasao').addEventListener('error', function () {
  this.outerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#0a2a5e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Prefeitura de Curitiba"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>';
});

$('#versaoTxt').textContent = `Versão ${VERSAO_APP} · valores de ${LIMITES.ano}`;
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !NO_GOOGLE) {
  const tinhaControle = !!navigator.serviceWorker.controller;
  let pediuAtualizar = false;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const avisar = w => toast('Nova versão do Rota Certa disponível.', 'Atualizar agora', () => { pediuAtualizar = true; w.postMessage('atualizar'); }, 0);
    if (reg.waiting && tinhaControle) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisar(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  /* recarrega só quando o usuário pediu a atualização — nunca na primeira visita */
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pediuAtualizar) location.reload(); });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.versao) $('#versaoTxt').textContent = `Versão ${e.data.versao} · valores de ${LIMITES.ano}`; });
  navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('versao'));
}

/* início */
(() => {
  const h = location.hash.slice(1);
  ir(TELAS[h] && h !== 'resultado' ? h : 'inicio', { semHash: true });
  pintarBotaoGerente();
  const sincronizar = () => {
    buscarConteudo().then(mudou => { if (mudou && !['consulta', 'gerente'].includes(st.tela)) render(); }).catch(() => {});
    atualizarRespostas();
  };
  sincronizar();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - ultimaBusca > 3 * 60 * 1000) sincronizar(); });
  addEventListener('online', sincronizar);
})();
