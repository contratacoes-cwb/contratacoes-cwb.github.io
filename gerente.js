/* =========================================================
   Rota Certa — Área do gerente
   © 2026 Rota Certa. Todos os direitos reservados.

   O gerente entra com senha, vê as consultas enviadas para
   observação, responde e edita o conteúdo do app (vale na hora
   para todos os aparelhos).
   ========================================================= */
'use strict';

const CHAVE_GERENTE = 'rotacerta.gerente';
const g = {
  aba: 'situacoes', lista: null, carregando: false, erro: '', filtro: 'abertas', aberta: null,
  secao: 'recado', rota: 'dispensaValor', rascunho: null, chaveRasc: null, sujo: false,
  ocupado: false, erroLogin: '', pendente: null
};

const SECOES = [
  ['recado', 'Recado na tela inicial', 'chat', 'Um aviso em destaque para todos, logo na tela inicial.'],
  ['estrategica', 'Contratação estratégica', 'alvo', 'A orientação que aparece quando a pessoa diz que a contratação é estratégica.'],
  ['prazos', 'Prazos de referência', 'relogio', 'Quanto tempo cada forma de contratar costuma levar na Prefeitura.'],
  ['limites', 'Limites de valor do ano', 'balanca', 'Os valores do decreto que decidem se cabe dispensa. Atualize em janeiro.'],
  ['rotas', 'Formas de contratar', 'rota', 'Resumo, passo a passo, boas práticas, riscos e jurisprudência de cada forma.']
];
const LISTAS_ROTA = [
  ['passos', 'Passo a passo', ['Etapa', 'Explicação', 'Base legal']],
  ['extras', 'Boas práticas', ['Boa prática', 'Explicação', 'Base legal']],
  ['riscos', 'Riscos', ['Risco', 'Explicação', 'Base legal']],
  ['juris', 'Jurisprudência', ['Título (ex.: Súmula TCU nº 247)', 'O que diz']]
];
const NOMES_LIMITE = [
  ['dispensaComprasServ', 'Dispensa: compras e outros serviços', 'art. 75, II'],
  ['dispensaObrasEng', 'Dispensa: obras, serviços de engenharia e manutenção de veículos', 'art. 75, I'],
  ['manutVeiculosForaSoma', 'Manutenção de veículos que não entra na soma do ano', 'art. 75, § 7º'],
  ['prontoPagamento', 'Contrato verbal: pequenas compras de pronto pagamento', 'art. 95, § 2º'],
  ['tecnicaPreco', 'Serviço técnico: técnica e preço obrigatória acima de', 'art. 37, § 2º'],
  ['grandeVulto', 'Contratação de grande vulto', 'art. 6º, XXII']
];
const ST_SIT = {
  nova: { txt: 'Nova', cls: 'st-nova', ico: 'ponto' },
  vista: { txt: 'Vista', cls: 'st-vista', ico: 'olho' },
  respondida: { txt: 'Respondida', cls: 'st-respondida', ico: 'ok' }
};
const pillSit = s => { const x = ST_SIT[s] || ST_SIT.nova; return `<span class="pill ${x.cls}">${ico(x.ico)}${x.txt}</span>`; };
const dataHora = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const quebras = s => esc(s).replace(/\n/g, '<br>');

/* ---------- sessão ---------- */
function sessaoGerente() {
  try { const s = JSON.parse(localStorage.getItem(CHAVE_GERENTE)); if (s && s.token && s.ate > Date.now()) return s; } catch (e) {}
  return null;
}
function sairGerente(msg) {
  const s = sessaoGerente();
  try { localStorage.removeItem(CHAVE_GERENTE); } catch (e) {}
  if (s && !msg) api('sair', { token: s.token }).catch(() => {});
  Object.assign(g, { lista: null, aberta: null, rascunho: null, chaveRasc: null, sujo: false, ocupado: false });
  if (msg) g.erroLogin = msg;
  pintarBotaoGerente();
  if (st.tela === 'gerente') render();
}
async function apiGerente(acao, dados = {}) {
  const s = sessaoGerente();
  if (!s) { sairGerente('Entre de novo com a senha de gerente.'); throw new Error('Entre de novo com a senha de gerente.'); }
  try { return await api(acao, Object.assign({ token: s.token }, dados)); }
  catch (e) { if (e.codigo === 'sessao') sairGerente(e.message); throw e; }
}
function pintarBotaoGerente() {
  const b = $('#btnGerente'); if (!b) return;
  b.hidden = !sessaoGerente();
  const n = (g.lista || []).filter(x => x.status === 'nova').length;
  const c = $('#contaNovas'); c.hidden = !n; c.textContent = n;
}

/* ---------- tela ---------- */
function telaGerente() {
  if (!API_URL) return `
    <div class="g-login card">${ico('cadeado')}<h2>Área do gerente</h2>
    <p class="sub">O servidor do Rota Certa ainda não foi ligado. Assim que for, a área do gerente funciona aqui.</p></div>`;
  if (!sessaoGerente()) return telaLoginGerente();
  const lista = g.lista || [];
  const novas = lista.filter(x => x.status === 'nova').length;
  const respondidas = lista.filter(x => x.status === 'respondida').length;
  const abas = [['situacoes', 'Consultas para observação', 'chat', novas], ['conteudo', 'Editar conteúdo', 'lapis'], ['conta', 'Senha e acesso', 'cadeado']];
  return `
  <section class="g-cab">
    <div>
      <div class="kicker">${ico('gerente')} Área do gerente</div>
      <h2>Olá! Aqui você acompanha e ajusta o Rota Certa.</h2>
      <p>O que você muda aqui vale na hora, para todos, no site e nos apps.</p>
    </div>
    <div class="g-kpis">
      <div class="g-kpi destaque"><b class="num">${g.lista ? novas : '–'}</b><span>novas</span></div>
      <div class="g-kpi"><b class="num">${g.lista ? lista.length - novas - respondidas : '–'}</b><span>vistas</span></div>
      <div class="g-kpi"><b class="num">${g.lista ? respondidas : '–'}</b><span>respondidas</span></div>
    </div>
  </section>
  <div class="abas g-abas" role="tablist">
    ${abas.map(([k, n, i, c]) => `<button role="tab" aria-selected="${g.aba === k}" data-g="aba" data-v="${k}">${ico(i)}${n}${c ? `<b class="contador">${c}</b>` : ''}</button>`).join('')}
  </div>
  ${g.aba === 'situacoes' ? gSituacoes() : g.aba === 'conteudo' ? gConteudo() : gConta()}`;
}

function telaLoginGerente() {
  return `
  <form class="g-login card" data-g-form="login" autocomplete="on">
    <span class="g-selo">${ico('gerente')}</span>
    <h2>Área do gerente</h2>
    <p class="sub">Entre com a senha para ver as consultas enviadas para observação e editar o conteúdo do Rota Certa.</p>
    <input type="text" name="usuario" value="gerente" autocomplete="username" hidden>
    <div class="campo"><label for="gSenha">Senha do gerente</label>
      <div class="g-senha"><input type="password" id="gSenha" name="senha" autocomplete="current-password" required data-foco>
      <button type="button" class="btn-icone" data-g="verSenha" aria-label="Mostrar a senha" title="Mostrar a senha">${ico('olho')}</button></div>
    </div>
    ${g.erroLogin ? `<div class="alerta perigo" role="alert">${ico('alerta')}<div>${esc(g.erroLogin)}</div></div>` : ''}
    <button class="btn acao grande" type="submit" ${g.ocupado ? 'disabled' : ''}>${g.ocupado ? 'Entrando…' : `${ico('cadeado')} Entrar`}</button>
    <p class="mini">Esqueceu a senha? Quem cuida da planilha do Rota Certa pode definir outra na aba <b>Config</b>.</p>
  </form>`;
}

/* ---------- situações ---------- */
async function carregarSituacoes() {
  g.carregando = true; g.erro = '';
  try { const j = await apiGerente('situacoes'); g.lista = j.situacoes || []; }
  catch (e) { g.erro = e.message; if (!g.lista) g.lista = null; }
  g.carregando = false;
  pintarBotaoGerente();
  if (st.tela === 'gerente') render();
}

function gSituacoes() {
  if (g.lista === null && !g.erro) {
    if (!g.carregando) setTimeout(carregarSituacoes);
    return `<div class="card g-carregando">${ico('atualizar')}<p>Buscando as consultas na planilha…</p></div>`;
  }
  if (g.erro && !g.lista) return `<div class="card vazio">${ico('alerta')}<p>${esc(g.erro)}</p><button class="btn" data-g="recarregar">${ico('atualizar')} Tentar de novo</button></div>`;
  const filtros = [['abertas', 'A responder', x => x.status !== 'respondida'], ['respondidas', 'Respondidas', x => x.status === 'respondida'], ['todas', 'Todas', () => true]];
  const f = filtros.find(x => x[0] === g.filtro) || filtros[0];
  const lista = g.lista.filter(f[2]);
  return `
  <div class="g-barra">
    <div class="seg" role="group" aria-label="Filtrar">${filtros.map(([k, n, fn]) => `<button class="${g.filtro === k ? 'sel' : ''}" aria-pressed="${g.filtro === k}" data-g="filtro" data-v="${k}">${n} <span class="num">(${g.lista.filter(fn).length})</span></button>`).join('')}</div>
    <button class="btn sec" data-g="recarregar" ${g.carregando ? 'disabled' : ''}>${ico('atualizar')} ${g.carregando ? 'Atualizando…' : 'Atualizar'}</button>
  </div>
  ${lista.length ? lista.map(cartaoSituacao).join('') : `<div class="card vazio">${ico(g.filtro === 'abertas' ? 'ok' : 'chat')}<p>${g.filtro === 'abertas' ? 'Tudo em dia! Nenhuma consulta esperando observação.' : 'Nenhuma consulta aqui ainda.'}</p>
    <p class="mini">Quando alguém tocar em <b>Enviar consulta para observação</b> no resultado, a consulta aparece aqui${g.lista.length ? '' : ' e você recebe um e-mail'}.</p></div>`}`;
}

function cartaoSituacao(x) {
  const aberta = g.aberta === x.id;
  const email = (String(x.contato || '').match(/[^\s<>]+@[^\s<>]+\.[^\s<>]+/) || [])[0] || '';
  return `
  <article class="sit ${aberta ? 'aberta' : ''} ${x.status}">
    <button class="sit-cab" data-g="abrir" data-v="${esc(x.id)}" aria-expanded="${aberta}">
      <span class="sit-quem"><b>${esc(x.nome)}</b><small>${esc(x.setor || 'Setor não informado')} · ${dataHora(x.recebida_em)}</small></span>
      <span class="sit-obj"><b>${esc(x.objeto)}${x.descricao ? ' — ' + esc(x.descricao) : ''}</b><small><span class="num">${fmt(x.valor)}</span> · ${esc(x.forma_recomendada)}${x.estrategica === 'Sim' ? ' · <span class="tag-estr">estratégica</span>' : ''}</small></span>
      ${pillSit(x.status)}
      <span class="sit-seta">${ico(aberta ? 'cima' : 'baixo')}</span>
    </button>
    ${aberta ? `
    <div class="sit-corpo">
      ${x.mensagem ? `<div class="sit-msg">${ico('chat')}<div><b>Mensagem de ${esc(String(x.nome).split(' ')[0])}</b>${quebras(x.mensagem)}</div></div>` : ''}
      <dl class="dados">
        ${x.contato ? `<dt>Contato</dt><dd>${email ? `<a href="mailto:${esc(email)}">${esc(x.contato)}</a>` : esc(x.contato)}</dd>` : ''}
        <dt>Natureza</dt><dd>${esc(x.natureza || '—')}</dd>
        ${Number(x.soma_ano) ? `<dt>Já gasto no ano</dt><dd class="num">${fmt(x.soma_ano)}</dd>` : ''}
        <dt>Estratégica</dt><dd>${esc(x.estrategica || 'Não informado')}</dd>
        ${x.situacoes ? `<dt>Situações</dt><dd>${esc(x.situacoes)}</dd>` : ''}
      </dl>
      <details class="mais"><summary>Ver a consulta completa</summary><pre class="sit-resumo">${esc(x.resumo)}</pre></details>
      <div class="campo"><label for="resp-${esc(x.id)}">Sua observação${x.respondida_em ? ` <span class="mini">· enviada em ${dataHora(x.respondida_em)}</span>` : ''}</label>
        <textarea id="resp-${esc(x.id)}" class="g-texto" rows="4" data-g-resp="${esc(x.id)}" placeholder="Escreva a sua observação. A pessoa vê a resposta no próprio Rota Certa, em Minhas consultas.">${esc(x.resposta || '')}</textarea></div>
      <div class="acoes">
        <button class="btn acao" data-g="responder" data-v="${esc(x.id)}" ${g.ocupado ? 'disabled' : ''}>${ico('enviar')} ${x.resposta ? 'Atualizar observação' : 'Enviar observação'}</button>
        ${email ? `<a class="btn sec" href="mailto:${esc(email)}?subject=${encodeURIComponent('Rota Certa — sua consulta')}">${ico('chat')} Responder por e-mail</a>` : ''}
        <button class="btn sec" data-g="copiarSit" data-v="${esc(x.id)}">${ico('copiar')} Copiar consulta</button>
        ${x.status === 'respondida' ? `<button class="btn sec" data-g="reabrir" data-v="${esc(x.id)}">Marcar como a responder</button>` : ''}
      </div>
    </div>` : ''}
  </article>`;
}

async function mudarSituacao(id, status, resposta) {
  const x = g.lista.find(s => s.id === id); if (!x) return;
  const antes = { status: x.status, resposta: x.resposta, respondida_em: x.respondida_em };
  x.status = status;
  if (resposta != null) { x.resposta = resposta; x.respondida_em = resposta.trim() ? new Date().toISOString() : ''; }
  pintarBotaoGerente();
  try { await apiGerente('atualizarSituacao', { id, status, resposta }); return true; }
  catch (e) { Object.assign(x, antes); pintarBotaoGerente(); toast(e.message); if (st.tela === 'gerente') render(); return false; }
}

/* ---------- conteúdo ---------- */
const chaveSecao = () => g.secao === 'rotas' ? 'rota:' + g.rota : g.secao;
const editado = chave => Object.prototype.hasOwnProperty.call(CONTEUDO, chave);

function gConteudo() {
  const chave = chaveSecao();
  if (g.chaveRasc !== chave) { g.rascunho = valorAtual(chave); g.chaveRasc = chave; g.sujo = false; }
  const sec = SECOES.find(s => s[0] === g.secao);
  const r = g.rascunho;
  let corpo = '';
  if (g.secao === 'recado') corpo = `
    <div class="campo"><label for="gRecado">Texto do recado</label>
    <textarea id="gRecado" class="g-texto" rows="5" maxlength="1200" data-gc="texto" placeholder="Ex.: A partir de março, toda dispensa acima de R$ 30 mil deve passar pela Assessoria Jurídica antes da publicação.">${esc(r.texto)}</textarea></div>
    <p class="mini">Deixe vazio para não mostrar recado.</p>`;
  else if (g.secao === 'estrategica') corpo = `
    <div class="campo"><label for="gEtit">Título</label><input type="text" id="gEtit" maxlength="80" data-gc="titulo" value="${esc(r.titulo)}"></div>
    <div class="campo"><label for="gEtxt">Explicação</label><textarea id="gEtxt" class="g-texto" rows="4" maxlength="1500" data-gc="texto">${esc(r.texto)}</textarea></div>
    ${editorLista('pontos', 'Pontos de atenção', ['Ponto', 'Explicação', 'Base legal'], r.pontos)}`;
  else if (g.secao === 'prazos') corpo = `
    <div class="alerta info" style="margin-top:0">${ico('info')}<div><b>A lei não fixa esses prazos.</b>São prazos de referência, do início do processo até a contratação, em dias corridos. Ajuste conforme a realidade da Prefeitura.</div></div>
    <div class="g-tabela" role="table">
      <div class="g-tl cab" role="row"><span role="columnheader">Forma de contratar</span><span role="columnheader">Mínimo</span><span role="columnheader">Máximo</span></div>
      ${Object.keys(PRAZOS).map(k => `<div class="g-tl" role="row"><span role="cell"><b>${esc(NOMES_PRAZO[k] || k)}</b></span>
        <label role="cell"><span class="visualmente-oculto">${esc(NOMES_PRAZO[k])}: mínimo em dias</span><input type="number" min="1" max="999" inputmode="numeric" data-gn="${k}.min" value="${r[k].min}"><i>dias</i></label>
        <label role="cell"><span class="visualmente-oculto">${esc(NOMES_PRAZO[k])}: máximo em dias</span><input type="number" min="1" max="999" inputmode="numeric" data-gn="${k}.max" value="${r[k].max}"><i>dias</i></label></div>`).join('')}
    </div>`;
  else if (g.secao === 'limites') corpo = `
    <div class="alerta aviso" style="margin-top:0">${ico('alerta')}<div><b>Confira com o decreto do ano.</b>Esses valores decidem se cabe dispensa em todas as consultas. Todo ano, em janeiro, sai um decreto federal novo com os valores atualizados.</div></div>
    <div class="g-duas">
      <div class="campo"><label for="gAno">Ano dos valores</label><input type="number" id="gAno" min="2024" max="2100" data-gn="ano" value="${r.ano}"></div>
      <div class="campo"><label for="gFonte">Fonte (decreto)</label><input type="text" id="gFonte" maxlength="160" data-gc="fonte" value="${esc(r.fonte)}"></div>
    </div>
    ${NOMES_LIMITE.map(([k, n, ref]) => `<div class="campo"><label for="gL-${k}">${esc(n)} <span class="ref">${ref}</span></label>
      <div class="campo-reais medio"><span>R$</span><input type="text" inputmode="numeric" autocomplete="off" id="gL-${k}" data-gm="${k}" value="${reaisCampo(r[k])}"></div></div>`).join('')}`;
  else corpo = `
    <div class="campo" style="margin-top:0"><label for="gRota">Qual forma de contratar?</label>
      <select id="gRota" data-g-rota>${Object.entries(ROTAS).map(([k, R]) => `<option value="${k}" ${g.rota === k ? 'selected' : ''}>${esc(R.nome)}${editado('rota:' + k) ? ' (editada)' : ''}</option>`).join('')}</select></div>
    <div class="campo"><label for="gResumo">Resumo</label><textarea id="gResumo" class="g-texto" rows="3" maxlength="800" data-gc="resumo">${esc(r.resumo)}</textarea></div>
    ${LISTAS_ROTA.map(([k, n, cols]) => editorLista(k, n, cols, r[k])).join('')}`;

  return `
  <div class="g-conteudo">
    <nav class="g-secoes" aria-label="Seções do conteúdo">
      ${SECOES.map(([k, n, i, d]) => `<button class="${g.secao === k ? 'sel' : ''}" aria-current="${g.secao === k}" data-g="secao" data-v="${k}">
        <span class="g-sec-ic">${ico(i)}</span><span><b>${esc(n)}</b><small>${esc(d)}</small>${(k === 'rotas' ? Object.keys(CONTEUDO).some(c => c.startsWith('rota:')) : editado(k)) ? `<span class="g-editado">${ico('lapis')}editado por você</span>` : ''}</span></button>`).join('')}
    </nav>
    <div class="card g-editor">
      <div class="g-ed-cab">
        <div><h2>${ico(sec[2])}${esc(sec[1])}</h2><p class="sub">${esc(sec[3])}</p></div>
        <span class="pill ${editado(chave) ? 'possivel' : 'naocabe'}">${editado(chave) ? `${ico('lapis')}Editado por você` : `${ico('ok')}Padrão do Rota Certa`}</span>
      </div>
      ${corpo}
      <div class="g-salvar ${g.sujo ? 'sujo' : ''}" id="gSalvarBarra">
        <span class="g-aviso-sujo">${ico('alerta')} Alterações ainda não salvas</span>
        <div class="acoes" style="margin:0">
          ${editado(chave) ? `<button class="btn sec" data-g="padrao">Voltar ao padrão</button>` : ''}
          <button class="btn sec" data-g="descartar" id="gDescartar" ${g.sujo ? '' : 'hidden'}>Descartar</button>
          <button class="btn acao" data-g="salvar" id="gSalvar" ${g.sujo && !g.ocupado ? '' : 'disabled'}>${ico('ok')} ${g.ocupado ? 'Salvando…' : 'Salvar para todos'}</button>
        </div>
      </div>
    </div>
  </div>`;
}

function editorLista(campo, titulo, cols, linhas) {
  return `
  <fieldset class="g-lista">
    <legend>${esc(titulo)} <span class="mini">(${linhas.length})</span></legend>
    ${linhas.map((l, i) => `
    <div class="g-item">
      <span class="g-num">${i + 1}</span>
      <div class="g-campos">
        ${cols.map((c, j) => j === 1
          ? `<label><span>${esc(c)}</span><textarea class="g-texto" rows="2" maxlength="1200" data-gc="${campo}.${i}.${j}">${esc(l[j])}</textarea></label>`
          : `<label class="${j === 2 ? 'g-ref' : ''}"><span>${esc(c)}</span><input type="text" maxlength="${j === 2 ? 80 : 160}" data-gc="${campo}.${i}.${j}" value="${esc(l[j])}"></label>`).join('')}
      </div>
      <div class="g-mover">
        <button class="btn-icone" data-g="lCima" data-p="${campo}" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Subir item ${i + 1}" title="Subir">${ico('cima')}</button>
        <button class="btn-icone" data-g="lBaixo" data-p="${campo}" data-i="${i}" ${i < linhas.length - 1 ? '' : 'disabled'} aria-label="Descer item ${i + 1}" title="Descer">${ico('baixo')}</button>
        <button class="btn-icone perigo" data-g="lApagar" data-p="${campo}" data-i="${i}" aria-label="Remover item ${i + 1}" title="Remover">${ico('lixo')}</button>
      </div>
    </div>`).join('')}
    <button class="btn sec" data-g="lNovo" data-p="${campo}" data-n="${cols.length}">${ico('mais')} Adicionar</button>
  </fieldset>`;
}

function porCaminho(obj, caminho, valor) {
  const p = caminho.split('.');
  let o = obj;
  for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
  o[p[p.length - 1]] = valor;
}
function marcarSujo() {
  g.sujo = true;
  const b = $('#gSalvarBarra'); if (!b) return;
  b.classList.add('sujo'); $('#gDescartar').hidden = false; $('#gSalvar').disabled = g.ocupado;
}

/* limpa e confere o rascunho antes de salvar; devolve [valor, erro] */
function validarRascunho(chave, r) {
  const limpa = (l, n) => l.map(x => x.map(s => String(s).trim())).filter(x => x.some(Boolean));
  if (chave === 'recado') return [{ texto: String(r.texto).trim() }];
  if (chave === 'prazos') {
    for (const k of Object.keys(r)) {
      const a = Math.round(r[k].min), b = Math.round(r[k].max);
      if (!(a > 0 && b > 0)) return [null, `Preencha os dias de "${NOMES_PRAZO[k]}".`];
      if (b < a) return [null, `Em "${NOMES_PRAZO[k]}", o máximo não pode ser menor que o mínimo.`];
      r[k] = { min: a, max: b };
    }
    return [r];
  }
  if (chave === 'limites') {
    if (!(r.ano >= 2024 && r.ano <= 2100)) return [null, 'Confira o ano dos valores.'];
    for (const [k, n] of NOMES_LIMITE) if (!(r[k] > 0)) return [null, `Preencha o valor de "${n}".`];
    if (!String(r.fonte).trim()) return [null, 'Informe a fonte (o decreto) dos valores.'];
    return [r];
  }
  if (chave === 'estrategica') {
    const pontos = limpa(r.pontos);
    if (!String(r.titulo).trim()) return [null, 'O título não pode ficar vazio.'];
    if (pontos.some(x => !x[0])) return [null, 'Todo ponto de atenção precisa de um título.'];
    return [{ titulo: r.titulo.trim(), texto: String(r.texto).trim(), pontos }];
  }
  const v = { resumo: String(r.resumo).trim() };
  if (!v.resumo) return [null, 'O resumo não pode ficar vazio.'];
  for (const [k, n] of LISTAS_ROTA) {
    v[k] = limpa(r[k]);
    if (v[k].some(x => !x[0])) return [null, `Em "${n}", todo item precisa de título.`];
  }
  if (!v.passos.length) return [null, 'O passo a passo precisa ter pelo menos uma etapa.'];
  return [v];
}

async function salvarSecao(valorFinal) {
  const chave = chaveSecao();
  let valor = valorFinal;
  if (valor === undefined) {
    const [v, erro] = validarRascunho(chave, clonar(g.rascunho));
    if (erro) { toast(erro, null, null, 5000); return; }
    valor = v;
  }
  g.ocupado = true; render();
  try {
    const j = await apiGerente('salvarConteudo', { chave, valor });
    const novo = clonar(CONTEUDO);
    if (valor === null) delete novo[chave]; else novo[chave] = valor;
    guardarConteudo(novo, j.atualizado);
    g.chaveRasc = null; g.ocupado = false;
    toast(valor === null ? 'Pronto: voltou ao padrão para todos.' : 'Salvo! Já está valendo para todos.');
  } catch (e) { g.ocupado = false; toast(e.message, null, null, 5000); }
  if (st.tela === 'gerente') render();
}

/* pergunta antes de perder alterações */
function seguro(fn) {
  if (!g.sujo) return fn();
  g.pendente = fn;
  modal(`<h3>${ico('alerta')} Descartar as alterações?</h3>
    <p class="sub">Você mudou esta seção e ainda não salvou.</p>
    <div class="acoes"><button class="btn sec" data-acao="fecharModal">Continuar editando</button><button class="btn perigo" data-g="confirmaPendente">Descartar</button></div>`, 'perigo');
}

/* ---------- conta ---------- */
function gConta() {
  const s = sessaoGerente();
  return `
  <div class="g-duas">
    <form class="card" data-g-form="senha">
      <h2>${ico('cadeado')} Trocar a senha</h2>
      <div class="campo"><label for="gAtual">Senha atual</label><input type="password" id="gAtual" name="atual" autocomplete="current-password" required></div>
      <div class="campo"><label for="gNova">Nova senha <span class="mini">(mínimo 6 caracteres)</span></label><input type="password" id="gNova" name="nova" autocomplete="new-password" minlength="6" required></div>
      <div class="campo"><label for="gNova2">Repita a nova senha</label><input type="password" id="gNova2" name="nova2" autocomplete="new-password" minlength="6" required></div>
      <div class="acoes"><button class="btn acao" type="submit" ${g.ocupado ? 'disabled' : ''}>${ico('ok')} Trocar senha</button></div>
    </form>
    <div class="card">
      <h2>${ico('planilha')} Onde ficam os dados</h2>
      <p class="sub">As consultas recebidas e tudo o que você edita ficam guardados numa planilha Google, com histórico de cada alteração.</p>
      ${s && s.planilha ? `<a class="btn sec" href="${esc(s.planilha)}" target="_blank" rel="noopener">${ico('planilha')} Abrir a planilha</a><p class="mini">A planilha abre só para quem tem acesso a ela no Google.</p>` : ''}
      <h2 style="margin-top:22px">${ico('sair')} Sair</h2>
      <p class="sub">Sua entrada vale por 6 horas neste aparelho. Para sair agora:</p>
      <button class="btn sec" data-g="sair">${ico('sair')} Sair da área do gerente</button>
    </div>
  </div>`;
}

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-g]');
  if (!el) return;
  const v = el.dataset.v;
  const lista = () => g.rascunho[el.dataset.p];
  switch (el.dataset.g) {
    case 'aba': seguro(() => { g.aba = v; g.sujo = false; g.chaveRasc = null; render(); }); break;
    case 'verSenha': { const i = $('#gSenha'); i.type = i.type === 'password' ? 'text' : 'password'; i.focus(); break; }
    case 'recarregar': g.erro = ''; carregarSituacoes(); render(); break;
    case 'filtro': g.filtro = v; g.aberta = null; render(); break;
    case 'abrir': {
      g.aberta = g.aberta === v ? null : v;
      const x = g.lista.find(s => s.id === v);
      if (g.aberta && x && x.status === 'nova') mudarSituacao(v, 'vista');
      render();
      if (g.aberta) { const a = main.querySelector('.sit.aberta'); a && a.scrollIntoView({ block: 'nearest' }); }
      break;
    }
    case 'responder': {
      const txt = (main.querySelector(`[data-g-resp="${CSS.escape(v)}"]`) || {}).value || '';
      if (!txt.trim()) { toast('Escreva a observação antes de enviar.'); break; }
      g.ocupado = true; render();
      mudarSituacao(v, 'respondida', txt.trim()).then(ok => {
        g.ocupado = false;
        if (ok) { toast('Observação enviada. A pessoa vê no próprio app.'); g.aberta = null; }
        render();
      });
      break;
    }
    case 'reabrir': mudarSituacao(v, 'vista').then(() => render()); render(); break;
    case 'copiarSit': { const x = g.lista.find(s => s.id === v); x && copiar(`De: ${x.nome}${x.setor ? ' (' + x.setor + ')' : ''}\n${x.mensagem ? 'Mensagem: ' + x.mensagem + '\n' : ''}\n${x.resumo}`, 'Consulta copiada.'); break; }
    case 'secao': seguro(() => { g.secao = v; g.chaveRasc = null; g.sujo = false; render(); }); break;
    case 'lNovo': lista().push(Array(Number(el.dataset.n)).fill('')); marcarSujo(); render();
      { const it = main.querySelectorAll(`.g-lista [data-gc^="${el.dataset.p}."]`); const u = it[it.length - Number(el.dataset.n)]; u && u.focus(); } break;
    case 'lApagar': lista().splice(Number(el.dataset.i), 1); marcarSujo(); render(); break;
    case 'lCima': case 'lBaixo': {
      const l = lista(), i = Number(el.dataset.i), j = el.dataset.g === 'lCima' ? i - 1 : i + 1;
      if (j < 0 || j >= l.length) break;
      [l[i], l[j]] = [l[j], l[i]]; marcarSujo(); render(); break;
    }
    case 'salvar': salvarSecao(); break;
    case 'descartar': g.chaveRasc = null; g.sujo = false; render(); toast('Alterações descartadas.'); break;
    case 'padrao':
      modal(`<h3>${ico('alerta')} Voltar ao padrão?</h3>
        <p class="sub">O texto que você editou nesta seção será trocado pelo padrão do Rota Certa, para todos. A versão editada continua guardada no histórico da planilha.</p>
        <div class="acoes"><button class="btn sec" data-acao="fecharModal">Cancelar</button><button class="btn perigo" data-g="confirmaPadrao">Voltar ao padrão</button></div>`, 'perigo');
      break;
    case 'confirmaPadrao': fecharModal(); salvarSecao(null); break;
    case 'confirmaPendente': { fecharModal(); const fn = g.pendente; g.pendente = null; g.sujo = false; g.chaveRasc = null; fn && fn(); break; }
    case 'sair': sairGerente(); toast('Você saiu da área do gerente.'); break;
  }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (!g.rascunho || st.tela !== 'gerente') return;
  if (el.dataset.gc) { porCaminho(g.rascunho, el.dataset.gc, el.value); marcarSujo(); }
  else if (el.dataset.gn) { porCaminho(g.rascunho, el.dataset.gn, Number(el.value)); marcarSujo(); }
  else if (el.dataset.gm) { porCaminho(g.rascunho, el.dataset.gm, mascaraReais(el)); marcarSujo(); }
});

document.addEventListener('change', e => {
  if (!e.target.hasAttribute('data-g-rota')) return;
  const novo = e.target.value;
  if (!g.sujo) { g.rota = novo; render(); return; }
  e.target.value = g.rota;
  seguro(() => { g.rota = novo; g.chaveRasc = null; render(); });
});

document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-g-form]');
  if (!f) return;
  e.preventDefault();
  if (g.ocupado) return;
  if (f.dataset.gForm === 'login') {
    const senha = f.senha.value;
    if (!senha) return;
    g.ocupado = true; g.erroLogin = ''; render();
    try {
      const j = await api('login', { senha });
      localStorage.setItem(CHAVE_GERENTE, JSON.stringify({ token: j.token, ate: Date.now() + (j.validade - 60) * 1000, planilha: j.planilha }));
      Object.assign(g, { ocupado: false, aba: 'situacoes', lista: null });
      pintarBotaoGerente();
      toast('Bem-vindo à área do gerente.');
    } catch (err) { g.ocupado = false; g.erroLogin = err.message; }
    render();
    if (!sessaoGerente()) { const i = $('#gSenha'); i && i.focus(); }
  }
  if (f.dataset.gForm === 'senha') {
    if (f.nova.value !== f.nova2.value) { toast('A nova senha e a repetição não são iguais.'); return; }
    g.ocupado = true; render();
    try { await apiGerente('trocarSenha', { atual: f.atual.value, nova: f.nova.value }); toast('Senha trocada com sucesso.'); }
    catch (err) { toast(err.message, null, null, 5000); }
    g.ocupado = false; render();
  }
});

/* avisa antes de sair da tela com alterações não salvas */
addEventListener('beforeunload', e => { if (g.sujo && st.tela === 'gerente') { e.preventDefault(); e.returnValue = ''; } });
