/* =========================================================
   Assistente de Contratações — regras (Lei 14.133/2021)
   © 2026 Rota Certa. Todos os direitos reservados.

   Os valores mudam todo ano por decreto (atualização pelo IPCA-E, art. 182).
   O gerente atualiza os limites, prazos e textos no próprio app
   (Área do gerente) e todos os aparelhos recebem na hora.
   Os valores abaixo são o PADRÃO, usado quando nada foi editado.
   ========================================================= */
'use strict';

const LIMITES = {
  ano: 2026,
  fonte: 'Decreto nº 12.807/2025 (vigente desde 01/01/2026)',
  dispensaObrasEng: 130984.20,     // art. 75, I — obras, serviços de engenharia e manutenção de veículos
  dispensaComprasServ: 65492.11,   // art. 75, II — demais compras e serviços
  manutVeiculosForaSoma: 10478.74, // art. 75, § 7º — manutenção de veículos que não entra na soma do § 1º
  prontoPagamento: 13098.41,       // art. 95, § 2º — contrato verbal / pronto pagamento
  tecnicaPreco: 392952.63,         // art. 37, § 2º — serviço técnico especializado: melhor técnica ou técnica e preço
  grandeVulto: 261968421.04        // art. 6º, XXII — obras, serviços e fornecimentos de grande vulto
};

/* Prazos de REFERÊNCIA (em dias corridos), do início do processo à contratação.
   A lei não fixa esses prazos: são exemplos da rotina, que o gerente ajusta
   no próprio app (Área do gerente) conforme a realidade da Prefeitura. */
const PRAZOS = {
  dispensaValor:   { min: 15, max: 30 },
  dispensaEmerg:   { min: 3,  max: 15 },
  dispensaDeserta: { min: 15, max: 30 },
  inexigibilidade: { min: 20, max: 45 },
  credenciamento:  { min: 45, max: 90 },
  pregao:          { min: 45, max: 90 },
  concorrencia:    { min: 90, max: 150 },
  concorrenciaTec: { min: 120, max: 180 }
};

const TIPOS_OBJETO = [
  { id: 'compra',      titulo: 'Compra de material ou bem', ex: 'material de expediente, mobiliário, equipamentos, uniformes', icone: '📦', limite: 'II' },
  { id: 'servico',     titulo: 'Serviço', ex: 'limpeza, vigilância, buffet, transporte, locação de equipamentos', icone: '🧰', limite: 'II' },
  { id: 'servEng',     titulo: 'Serviço de engenharia', ex: 'manutenção predial, reformas pequenas, instalações elétricas', icone: '🛠️', limite: 'I' },
  { id: 'obra',        titulo: 'Obra', ex: 'construção, ampliação, reforma estrutural', icone: '🏗️', limite: 'I' },
  { id: 'veiculos',    titulo: 'Manutenção de veículos', ex: 'revisão, peças, conserto da frota', icone: '🚗', limite: 'I' },
  { id: 'tecnico',     titulo: 'Serviço técnico especializado', ex: 'consultoria, pareceres, auditoria, treinamento, projetos (natureza intelectual)', icone: '🎓', limite: 'II' },
  { id: 'artistico',   titulo: 'Show ou artista', ex: 'apresentação artística em evento', icone: '🎭', limite: 'II' },
  { id: 'imovel',      titulo: 'Compra ou aluguel de imóvel', ex: 'imóvel para sede, unidade de atendimento', icone: '🏢', limite: 'II' }
];

const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* Base legal com o inciso exato da dispensa por valor */
function baseDe(rota, tipo) {
  const R = ROTAS[rota];
  if (rota !== 'dispensaValor') return R.base;
  const t = TIPOS_OBJETO.find(x => x.id === tipo);
  return R.base.replace('I ou II', t && t.limite === 'I' ? 'I' : 'II');
}

function limiteDispensa(tipo, dobro) {
  const t = TIPOS_OBJETO.find(x => x.id === tipo);
  const base = t && t.limite === 'I' ? LIMITES.dispensaObrasEng : LIMITES.dispensaComprasServ;
  return dobro ? base * 2 : base;
}

/* ---------- Biblioteca: passos, documentos, riscos e fundamentos ---------- */

const PASSOS_DIRETA = [
  ['Documento de Formalização da Demanda (DFD)', 'Explique a necessidade: o que, quanto, para quando e por quê.', 'art. 72, I'],
  ['Estudo Técnico Preliminar e análise de riscos, se for o caso', 'Em contratações simples a autoridade pode dispensar o ETP, mas registre o motivo.', 'art. 72, I; art. 18, § 1º'],
  ['Termo de Referência (ou projeto básico/executivo)', 'Descreva o objeto com precisão, sem indicar marca sem justificativa.', 'art. 72, I; art. 6º, XXIII'],
  ['Estimativa de despesa (pesquisa de preços)', 'Use painel de preços/PNCP, contratações similares e, se preciso, no mínimo 3 fornecedores.', 'art. 72, II; art. 23'],
  ['Parecer jurídico e pareceres técnicos', 'Quando exigidos pela norma local ou pelo caso.', 'art. 72, III; art. 53'],
  ['Comprovação de recurso orçamentário', 'Reserva/indicação da dotação orçamentária.', 'art. 72, IV'],
  ['Habilitação e qualificação mínima do fornecedor', 'Certidões de regularidade fiscal, trabalhista, FGTS etc.', 'art. 72, V'],
  ['Razão da escolha do fornecedor', 'Registre por que esse fornecedor foi o escolhido.', 'art. 72, VI'],
  ['Justificativa do preço', 'Mostre que o preço está compatível com o mercado.', 'art. 72, VII'],
  ['Autorização da autoridade competente', 'Ato assinado por quem tem competência.', 'art. 72, VIII'],
  ['Publicação no sítio oficial / PNCP', 'O ato que autoriza a contratação direta (ou seu extrato) deve ficar disponível ao público.', 'art. 72, parágrafo único; art. 94'],
  ['Contrato ou instrumento equivalente e nomeação de fiscal', 'Nota de empenho/ordem de serviço quando cabível; designe gestor e fiscal.', 'art. 95; art. 117']
];

const PASSOS_LICITACAO = [
  ['Documento de Formalização da Demanda (DFD)', 'Necessidade, quantidade, prazo e justificativa.', 'art. 12, VII; art. 18'],
  ['Estudo Técnico Preliminar (ETP)', 'Avalia soluções possíveis e mostra que a escolhida é a melhor.', 'art. 18, § 1º'],
  ['Mapa de riscos', 'Liste riscos que podem atrapalhar a licitação e o contrato e como tratá-los.', 'art. 18, X'],
  ['Termo de Referência ou projeto básico', 'Objeto preciso, quantidades, prazos, critérios de aceitação.', 'art. 6º, XXIII e XXV; art. 40'],
  ['Pesquisa de preços (valor estimado)', 'Painel de preços/PNCP, contratações similares, mídia especializada, fornecedores.', 'art. 23'],
  ['Reserva orçamentária', 'Indicação da dotação.', 'art. 18, caput'],
  ['Minuta do edital e do contrato', 'Use os modelos padronizados do órgão sempre que existirem.', 'art. 18, VI; art. 25'],
  ['Parecer jurídico', 'Controle prévio de legalidade.', 'art. 53'],
  ['Publicação do edital no PNCP e no sítio oficial', 'Respeite o prazo mínimo entre a publicação e a sessão.', 'art. 54; art. 55'],
  ['Sessão pública, julgamento e habilitação', 'Preferencialmente na forma eletrônica.', 'art. 17; arts. 59 a 70'],
  ['Recursos', 'Prazo de 3 dias úteis para recurso.', 'art. 165'],
  ['Adjudicação e homologação', 'Pela autoridade competente.', 'art. 71'],
  ['Assinatura do contrato e nomeação de gestor e fiscal', 'Divulgue o contrato no PNCP.', 'art. 92; art. 94; art. 117']
];

const RISCO_GERAL = [
  ['Responsabilização pessoal', 'Contratação direta indevida, com dolo, fraude ou erro grosseiro, gera responsabilidade solidária do agente e do contratado.', 'art. 73'],
  ['Sobrepreço', 'Pesquisa de preços fraca abre caminho para pagar acima do mercado.', 'art. 23']
];

const ROTAS = {
  dispensaValor: {
    nome: 'Dispensa de licitação por valor',
    curto: 'Dispensa por valor',
    cor: 'dispensa',
    resumo: 'O caminho mais rápido e simples. O valor está dentro do limite da lei, então não precisa licitar — mas precisa de processo instruído.',
    base: 'Lei 14.133/2021, art. 75, I ou II, e art. 72',
    prazo: 'dispensaValor',
    passos: PASSOS_DIRETA,
    extras: [
      ['Dispensa eletrônica (recomendado)', 'Publique aviso no sítio oficial por no mínimo 3 dias úteis para receber propostas — amplia a competição e protege o servidor.', 'art. 75, § 3º'],
      ['Pagamento preferencial por cartão de pagamento', 'Quando possível, com o extrato divulgado no PNCP.', 'art. 75, § 4º']
    ],
    riscos: [
      ['Fracionamento de despesa', 'Dividir uma compra para caber no limite é proibido. A soma do ano, na mesma unidade gestora, para objetos do mesmo ramo, é o que vale.', 'art. 75, § 1º'],
      ['Falta de pesquisa de preços', 'Escolher um fornecedor sem comparar preços expõe a sobrepreço e a apontamentos do Tribunal de Contas.', 'art. 72, II e VII; art. 23'],
      ...RISCO_GERAL
    ],
    juris: [
      ['Entendimento reiterado do TCU sobre fracionamento', 'O planejamento deve considerar a demanda do exercício inteiro; contratações sucessivas de mesma natureza que, somadas, ultrapassam o limite caracterizam fracionamento indevido.'],
      ['Súmula TCU nº 222', 'As decisões do TCU sobre normas gerais de licitação devem ser acatadas também por Estados e Municípios.']
    ]
  },

  dispensaEmerg: {
    nome: 'Dispensa por emergência ou calamidade',
    curto: 'Dispensa emergencial',
    cor: 'especial',
    resumo: 'Só para situação que, se não for atendida já, causa prejuízo ou risco a pessoas, obras, serviços ou bens. Prazo máximo de 1 ano, contado da data da emergência.',
    base: 'Lei 14.133/2021, art. 75, VIII, e art. 72',
    prazo: 'dispensaEmerg',
    passos: [
      ['Caracterizar a emergência', 'Descreva o fato, o risco concreto e por que não dá para esperar uma licitação.', 'art. 75, VIII'],
      ['Limitar o objeto ao necessário', 'Contrate apenas o que for preciso para afastar o risco, com conclusão em até 1 ano contado da data da emergência ou calamidade.', 'art. 75, VIII'],
      ...PASSOS_DIRETA.slice(3)
    ],
    extras: [
      ['Inicie a licitação definitiva', 'Em paralelo, comece a licitação para a contratação regular.', 'boa prática']
    ],
    riscos: [
      ['Prorrogação proibida', 'O contrato emergencial não pode ser prorrogado, e a mesma empresa não pode ser recontratada com base na mesma emergência.', 'art. 75, VIII'],
      ['"Emergência fabricada"', 'Se a urgência veio de falta de planejamento, a contratação pode ocorrer, mas quem deu causa deve ser responsabilizado.', 'art. 75, § 6º'],
      ...RISCO_GERAL
    ],
    juris: [
      ['Entendimento do TCU', 'A situação emergencial deve ser concreta e demonstrada no processo; a contratação deve se restringir ao necessário para afastar o risco.']
    ]
  },

  dispensaDeserta: {
    nome: 'Dispensa por licitação deserta ou fracassada',
    curto: 'Dispensa (licitação deserta/fracassada)',
    cor: 'especial',
    resumo: 'Quando a licitação, feita há menos de 1 ano, não teve interessados ou propostas válidas. As condições do edital devem ser mantidas.',
    base: 'Lei 14.133/2021, art. 75, III, e art. 72',
    prazo: 'dispensaDeserta',
    passos: [
      ['Juntar a licitação anterior', 'Comprove que foi deserta ou fracassada e que tem menos de 1 ano.', 'art. 75, III'],
      ...PASSOS_DIRETA
    ],
    extras: [],
    riscos: [
      ['Mudar as condições', 'Se o objeto, quantidades ou exigências mudarem, a dispensa deixa de valer.', 'art. 75, III'],
      ...RISCO_GERAL
    ],
    juris: []
  },

  inexExclusivo: {
    nome: 'Inexigibilidade — fornecedor exclusivo',
    curto: 'Inexigibilidade (exclusivo)',
    cor: 'inex',
    resumo: 'Quando só um fornecedor no mercado pode entregar o objeto, a competição é inviável e a licitação não é exigível.',
    base: 'Lei 14.133/2021, art. 74, I e § 1º, e art. 72',
    prazo: 'inexigibilidade',
    passos: [
      ['Comprovar a exclusividade', 'Atestado de exclusividade, contrato de exclusividade, declaração do fabricante ou outro documento idôneo.', 'art. 74, § 1º'],
      ['Conferir a veracidade do documento', 'Confirme junto à entidade emissora — é dever do agente.', 'Súmula TCU 255'],
      ...PASSOS_DIRETA
    ],
    extras: [],
    riscos: [
      ['Preferência por marca', 'É proibido escolher marca específica sem justificativa técnica — isso gera "exclusividade" artificial.', 'art. 74, § 1º'],
      ['Documento de exclusividade falso ou genérico', 'Atestado que não cobre a região ou o produto não comprova nada.', 'Súmula TCU 255'],
      ...RISCO_GERAL
    ],
    juris: [
      ['Súmula TCU nº 255', 'Quando o objeto só pode ser fornecido por produtor, empresa ou representante exclusivo, o agente deve adotar providências para confirmar a veracidade da documentação de exclusividade.']
    ]
  },

  inexTecnico: {
    nome: 'Inexigibilidade — serviço técnico com notória especialização',
    curto: 'Inexigibilidade (notória especialização)',
    cor: 'inex',
    resumo: 'Serviço técnico especializado de natureza predominantemente intelectual, prestado por profissional ou empresa de notória especialização.',
    base: 'Lei 14.133/2021, art. 74, III e § 3º, e art. 72',
    prazo: 'inexigibilidade',
    passos: [
      ['Enquadrar o serviço', 'Deve estar entre os serviços técnicos do art. 6º, XVIII (estudos, pareceres, auditorias, treinamento, patrocínio de causas etc.).', 'art. 74, III'],
      ['Comprovar a notória especialização', 'Desempenho anterior, estudos, experiências, publicações, equipe técnica — que demonstrem que o trabalho é o mais adequado.', 'art. 74, § 3º'],
      ...PASSOS_DIRETA
    ],
    extras: [],
    riscos: [
      ['Publicidade e divulgação', 'É vedada a inexigibilidade para serviços de publicidade e divulgação.', 'art. 74, III'],
      ['Subcontratação', 'É vedada a subcontratação de quem justificou a inexigibilidade.', 'art. 74, § 4º'],
      ...RISCO_GERAL
    ],
    juris: [
      ['Súmula TCU nº 252 (editada sob a lei anterior)', 'A inexigibilidade para serviços técnicos pressupõe serviço técnico especializado, natureza singular e notória especialização do contratado.']
    ]
  },

  inexArtista: {
    nome: 'Inexigibilidade — artista consagrado',
    curto: 'Inexigibilidade (artista)',
    cor: 'inex',
    resumo: 'Contratação de profissional do setor artístico, diretamente ou por empresário exclusivo, consagrado pela crítica ou pela opinião pública.',
    base: 'Lei 14.133/2021, art. 74, II e § 2º, e art. 72',
    prazo: 'inexigibilidade',
    passos: [
      ['Comprovar a consagração', 'Matérias, premiações, agenda de shows, público.', 'art. 74, II'],
      ['Comprovar o empresário exclusivo', 'Contrato de exclusividade permanente e contínuo — não vale autorização só para a data do evento.', 'art. 74, § 2º'],
      ...PASSOS_DIRETA
    ],
    extras: [],
    riscos: [
      ['Exclusividade só para o evento', 'Carta de exclusividade restrita à data do show não serve.', 'art. 74, § 2º'],
      ['Cachê fora do mercado', 'Compare com cachês do mesmo artista em outros contratantes.', 'art. 72, VII'],
      ...RISCO_GERAL
    ],
    juris: []
  },

  inexImovel: {
    nome: 'Inexigibilidade — compra ou aluguel de imóvel',
    curto: 'Inexigibilidade (imóvel)',
    cor: 'inex',
    resumo: 'Quando as características de instalação e localização tornam necessária a escolha de um imóvel específico.',
    base: 'Lei 14.133/2021, art. 74, V e § 5º, e art. 72',
    prazo: 'inexigibilidade',
    passos: [
      ['Avaliação prévia do imóvel', 'Laudo de avaliação, estado de conservação, custos de adaptação e prazo de amortização.', 'art. 74, § 5º, I'],
      ['Certificar que não há imóvel público vago que sirva', 'Consulta ao patrimônio do Município.', 'art. 74, § 5º, II'],
      ['Justificar a singularidade', 'Por que este imóvel, e não outro, atende ao interesse público.', 'art. 74, § 5º, III'],
      ...PASSOS_DIRETA
    ],
    extras: [],
    riscos: [
      ['Valor acima da avaliação', 'O preço deve ser compatível com o laudo.', 'art. 74, § 5º'],
      ...RISCO_GERAL
    ],
    juris: []
  },

  credenciamento: {
    nome: 'Credenciamento',
    curto: 'Credenciamento',
    cor: 'inex',
    resumo: 'Quando é vantajoso contratar todos os interessados que cumprirem os requisitos, ao mesmo tempo (ex.: rede credenciada), com preço fixado pela Administração.',
    base: 'Lei 14.133/2021, art. 74, IV, e art. 79',
    prazo: 'credenciamento',
    passos: [
      ['Edital de chamamento público', 'Fica permanentemente aberto a novos interessados.', 'art. 79, parágrafo único, I'],
      ['Fixar o valor da contratação', 'O preço é definido pela Administração.', 'art. 79, parágrafo único, III'],
      ['Critério objetivo de distribuição da demanda', 'Para quando o objeto não puder ser contratado de todos ao mesmo tempo.', 'art. 79, parágrafo único, II'],
      ...PASSOS_DIRETA.slice(3)
    ],
    extras: [],
    riscos: [
      ['Uso indevido', 'Se só há espaço para um contratado, credenciamento não é o caminho — licite.', 'art. 79'],
      ...RISCO_GERAL
    ],
    juris: []
  },

  pregao: {
    nome: 'Licitação — Pregão (eletrônico)',
    curto: 'Pregão',
    cor: 'pregao',
    resumo: 'Modalidade obrigatória para bens e serviços comuns (inclusive serviços comuns de engenharia). Critério: menor preço ou maior desconto.',
    base: 'Lei 14.133/2021, art. 6º, XLI; art. 28, I; art. 29',
    prazo: 'pregao',
    passos: PASSOS_LICITACAO,
    extras: [
      ['Considere Ata de Registro de Preços', 'Se a demanda é frequente ou incerta, registre preços e contrate conforme a necessidade.', 'arts. 82 a 86'],
      ['Divida em itens ou lotes quando possível', 'Amplia a competição e costuma baixar o preço.', 'art. 40, V, b; Súmula TCU 247']
    ],
    riscos: [
      ['Especificação ruim do objeto', 'Descrição vaga leva a produto de baixa qualidade; descrição restritiva direciona a licitação.', 'Súmula TCU 177'],
      ['Licitação deserta ou fracassada', 'Preço estimado irreal afasta fornecedores.', 'art. 23'],
      ['Impugnações e recursos', 'Podem atrasar o cronograma — publique com antecedência.', 'arts. 164 e 165']
    ],
    juris: [
      ['Súmula TCU nº 177', 'A definição precisa e suficiente do objeto licitado é regra indispensável da competição.'],
      ['Súmula TCU nº 247', 'É obrigatória a adjudicação por item, e não por preço global, quando o objeto for divisível sem prejuízo do conjunto.']
    ]
  },

  concorrencia: {
    nome: 'Licitação — Concorrência',
    curto: 'Concorrência',
    cor: 'concorrencia',
    resumo: 'Para obras, serviços especiais e serviços de engenharia que não sejam comuns, e bens/serviços especiais.',
    base: 'Lei 14.133/2021, art. 6º, XXXVIII; art. 28, II; art. 29',
    prazo: 'concorrencia',
    passos: PASSOS_LICITACAO,
    extras: [
      ['Projeto básico/executivo para obras', 'Obras e serviços de engenharia exigem projeto adequado antes da licitação.', 'art. 6º, XXV e XXVI; art. 18']
    ],
    riscos: [
      ['Projeto deficiente', 'Gera aditivos, atrasos e sobrepreço durante a obra.', 'art. 6º, XXV'],
      ['Prazo longo', 'Planeje com antecedência — o edital precisa de 10 a 60 dias úteis de publicação, conforme o caso.', 'art. 55'],
      ['Especificação ruim do objeto', 'Descrição vaga ou restritiva compromete a competição.', 'Súmula TCU 177']
    ],
    juris: [
      ['Súmula TCU nº 177', 'A definição precisa e suficiente do objeto licitado é regra indispensável da competição.'],
      ['Súmula TCU nº 247', 'Adjudicação por item quando o objeto for divisível.']
    ]
  },

  concorrenciaTec: {
    nome: 'Licitação — Concorrência por técnica e preço',
    curto: 'Concorrência (técnica e preço)',
    cor: 'concorrencia',
    resumo: 'Serviço técnico especializado de natureza intelectual sem notória especialização que justifique inexigibilidade.',
    base: 'Lei 14.133/2021, art. 36, § 1º; art. 37, § 2º',
    prazo: 'concorrenciaTec',
    passos: PASSOS_LICITACAO,
    extras: [],
    riscos: [
      ['Critérios técnicos subjetivos', 'Os critérios de pontuação precisam ser objetivos e verificáveis.', 'art. 37'],
      ['Prazo de publicação maior', '35 dias úteis quando o julgamento é por técnica e preço ou melhor técnica.', 'art. 55, IV']
    ],
    juris: []
  }
};

/* Prazo mínimo de publicação do edital (art. 55) — dias úteis */
function prazoPublicacao(tipo, comum, rota) {
  if (rota === 'concorrenciaTec') return { dias: 35, ref: 'art. 55, IV' };
  if (tipo === 'compra') return comum ? { dias: 8, ref: 'art. 55, I, a' } : { dias: 15, ref: 'art. 55, I, b' };
  const comumServ = tipo === 'veiculos' || ((tipo === 'servico' || tipo === 'servEng' || tipo === 'obra') && comum);
  return comumServ ? { dias: 10, ref: 'art. 55, II, a' } : { dias: 25, ref: 'art. 55, II, b' };
}

/* ---------- Motor de decisão ---------- */
/*  d = { tipo, comum, valor, somaAno, emergencia, deserta, exclusivo,
          notoria, credenciamento, variosFornecedores, dobro }
    Avalia a COMPATIBILIDADE de cada forma de contratar com o caso:
    status 'recomendado' (mais compatível), 'possivel' (compatível) ou
    'naocabe' (não compatível), sempre com o porquê e a base legal.      */
function analisar(d) {
  const tipo = d.tipo;
  const valor = Number(d.valor) || 0;
  const somaAno = Number(d.somaAno) || 0;
  const lim = limiteDispensa(tipo, d.dobro);
  const tObj = TIPOS_OBJETO.find(x => x.id === tipo);
  const inciso = tObj && tObj.limite === 'I' ? 'I' : 'II';
  const foraDaSoma = tipo === 'veiculos' && valor <= LIMITES.manutVeiculosForaSoma;
  const total = foraDaSoma ? valor : valor + somaAno;
  const comumObj = (['compra', 'servico', 'veiculos'].includes(tipo) && d.comum !== false) || (tipo === 'servEng' && d.comum !== false);
  const especialObj = ['compra', 'servico', 'servEng'].includes(tipo) && d.comum === false;
  const out = [];
  const alertas = [];
  const sim = (rota, motivo, ref) => out.push({ rota, status: 'possivel', motivo, ref });
  const nao = (rota, motivo, ref) => out.push({ rota, status: 'naocabe', motivo, ref });

  /* ---- Dispensas (art. 75) ---- */
  if (tipo === 'imovel') nao('dispensaValor', 'Compra ou aluguel de imóvel não entra na dispensa por valor, que é para obras, serviços e compras.', 'art. 75, I e II');
  else if (!valor) nao('dispensaValor', 'Informe o valor estimado para avaliar a dispensa por valor.', 'art. 75, I e II');
  else if (total <= lim) sim('dispensaValor', `O valor ${somaAno && !foraDaSoma ? 'somado ao que já foi gasto no ano ' : ''}(${fmt(total)}) está dentro do limite de ${fmt(lim)}.`, `art. 75, ${inciso}`);
  else if (valor <= lim) {
    nao('dispensaValor', `Sozinho o valor cabe, mas somado ao que já foi gasto no ano com o mesmo ramo (${fmt(total)}) passa do limite de ${fmt(lim)}. Dividir para caber seria fracionamento.`, 'art. 75, § 1º');
    alertas.push(['perigo', 'Atenção ao fracionamento', `Somando ${fmt(somaAno)} já contratados no ano com ${fmt(valor)}, o total (${fmt(total)}) passa do limite de dispensa (${fmt(lim)}). Isso é vedado pelo art. 75, § 1º.`]);
  } else nao('dispensaValor', `O valor (${fmt(valor)}) passa do limite de dispensa, que é de ${fmt(lim)}.`, `art. 75, ${inciso}`);

  if (valor > 0 && tipo !== 'imovel') {
    if (foraDaSoma) alertas.push(['info', 'Manutenção de veículos de pequeno valor', `Até ${fmt(LIMITES.manutVeiculosForaSoma)} a manutenção de veículos não entra na soma do ano (art. 75, § 7º).`]);
    if (valor <= LIMITES.prontoPagamento && total <= lim) alertas.push(['info', 'Pequena compra de pronto pagamento', `Até ${fmt(LIMITES.prontoPagamento)}, com entrega imediata e pagamento à vista, admite-se contrato verbal (art. 95, § 2º). O processo de dispensa continua necessário.`]);
  }

  if (d.emergencia) sim('dispensaEmerg', 'Situação de emergência ou calamidade informada: contrate só o necessário, com conclusão em até 1 ano.', 'art. 75, VIII');
  else nao('dispensaEmerg', 'Não foi informada situação de emergência ou calamidade que exija contratação imediata.', 'art. 75, VIII');

  if (d.deserta) sim('dispensaDeserta', 'Licitação deserta ou fracassada há menos de 1 ano: mantenha todas as condições do edital.', 'art. 75, III');
  else nao('dispensaDeserta', 'Não houve licitação deserta ou fracassada, com o mesmo objeto, nos últimos 12 meses.', 'art. 75, III');

  /* ---- Inexigibilidades (art. 74) ---- */
  if (!['artistico', 'imovel'].includes(tipo)) {
    if (d.exclusivo) sim('inexExclusivo', 'Fornecedor exclusivo informado: a exclusividade precisa ser comprovada por documento idôneo.', 'art. 74, I e § 1º');
    else nao('inexExclusivo', d.variosFornecedores === 'sim'
      ? 'Há vários fornecedores que podem atender: a competição é possível, então não há inexigibilidade.'
      : 'Sem documento que comprove a exclusividade, a inexigibilidade não se sustenta.', 'art. 74, I e § 1º; Súmula TCU 255');
  }
  if (tipo === 'artistico') sim('inexArtista', 'Profissional do setor artístico consagrado pela crítica ou pelo público, contratado diretamente ou por empresário exclusivo.', 'art. 74, II e § 2º');
  else nao('inexArtista', 'Só se aplica à contratação de profissional do setor artístico.', 'art. 74, II');

  if (tipo === 'tecnico') {
    if (d.notoria) sim('inexTecnico', 'Notória especialização informada: documente por que o trabalho deste profissional é o mais adequado.', 'art. 74, III e § 3º');
    else nao('inexTecnico', 'Sem notória especialização comprovada do profissional ou da empresa.', 'art. 74, III e § 3º');
  } else nao('inexTecnico', 'Só para serviços técnicos especializados de natureza predominantemente intelectual.', 'art. 74, III');

  if (tipo === 'imovel') sim('inexImovel', 'Se as instalações e a localização tornam necessária a escolha de um imóvel específico.', 'art. 74, V e § 5º');
  else nao('inexImovel', 'Só para compra ou aluguel de imóvel.', 'art. 74, V');

  if (d.credenciamento) sim('credenciamento', 'Interessa contratar todos os que cumprirem os requisitos, ao mesmo tempo e com preço fixo.', 'art. 74, IV; art. 79');
  else nao('credenciamento', 'Só quando interessa contratar todos os interessados ao mesmo tempo, com preço fixado pela Administração.', 'art. 74, IV; art. 79');

  /* ---- Licitação (modalidades) ---- */
  if (comumObj) sim('pregao', 'Bem ou serviço comum: o pregão é a modalidade obrigatória de licitação.', 'art. 6º, XLI; art. 29');
  else if (tipo === 'obra') nao('pregao', 'O pregão não se aplica a obras.', 'art. 29, parágrafo único');
  else if (tipo === 'tecnico') nao('pregao', 'O pregão não se aplica a serviços técnicos especializados de natureza intelectual.', 'art. 29, parágrafo único');
  else if (tipo === 'servEng') nao('pregao', 'O pregão só serve para serviços comuns de engenharia, e este foi indicado como especial.', 'art. 29, parágrafo único');
  else if (tipo === 'imovel') nao('pregao', 'O pregão não se aplica à compra ou ao aluguel de imóvel.', 'art. 6º, XLI');
  else if (tipo === 'artistico') nao('pregao', 'Apresentação artística não é bem ou serviço comum, comparável só pelo preço.', 'art. 6º, XIII e XLI');
  else nao('pregao', 'Objeto especial (não comum): o pregão é só para bens e serviços comuns.', 'art. 6º, XIII e XLI');

  if (tipo === 'tecnico') {
    sim('concorrenciaTec', valor > LIMITES.tecnicaPreco
      ? `Serviço intelectual acima de ${fmt(LIMITES.tecnicaPreco)}: concorrência com julgamento obrigatório por técnica e preço ou melhor técnica.`
      : 'Serviço técnico intelectual não admite pregão: concorrência, preferencialmente por técnica e preço.', 'art. 36, § 1º; art. 37, § 2º');
  } else if (tipo === 'obra') sim('concorrencia', 'Obras são licitadas por concorrência.', 'art. 6º, XXXVIII; art. 29, parágrafo único');
  else if (tipo === 'imovel') sim('concorrencia', 'Se não houver imóvel singular, a compra ou locação deve ser licitada, com avaliação prévia.', 'art. 51');
  else if (especialObj) sim('concorrencia', 'Objeto especial (não comum): a modalidade é a concorrência.', 'art. 6º, XXXVIII');
  else if (tipo === 'artistico') nao('concorrencia', 'Para escolher trabalho artístico por competição, a modalidade é o concurso; para artista consagrado, a inexigibilidade.', 'art. 6º, XXXIX; art. 74, II');
  else nao('concorrencia', 'Para bem ou serviço comum, a lei exige o pregão, e não a concorrência.', 'art. 6º, XLI');

  /* ---- Alertas gerais ---- */
  if (tipo === 'servico' && /public|divulga|propaganda/i.test(d.descricao || '')) alertas.push(['perigo', 'Publicidade', 'Serviços de publicidade têm lei própria (Lei 12.232/2010) e não admitem inexigibilidade.']);
  if (valor >= LIMITES.grandeVulto) alertas.push(['info', 'Contratação de grande vulto', `Acima de ${fmt(LIMITES.grandeVulto)} há exigências adicionais (ex.: programa de integridade do vencedor, art. 25, § 4º).`]);
  if (d.variosFornecedores === 'nao' && !d.exclusivo && !['artistico', 'imovel'].includes(tipo)) alertas.push(['aviso', 'Só um fornecedor?', 'Se de fato só existe um fornecedor, a inexigibilidade exige prova da exclusividade (art. 74, § 1º). Sem prova, licite: às vezes aparecem concorrentes.']);

  /* ---- A mais compatível: a mais simples e rápida entre as compatíveis ---- */
  const ordem = ['dispensaValor', 'dispensaDeserta', 'inexExclusivo', 'inexArtista', 'inexImovel', 'inexTecnico', 'credenciamento', 'dispensaEmerg', 'pregao', 'concorrencia', 'concorrenciaTec'];
  const pos = o => ordem.indexOf(o.rota);
  const compat = out.filter(o => o.status === 'possivel').sort((a, b) => pos(a) - pos(b));
  const principal = compat[0];
  if (principal) principal.status = 'recomendado';
  const opcoes = [...compat, ...out.filter(o => o.status === 'naocabe').sort((a, b) => pos(a) - pos(b))];
  const lic = tipo === 'tecnico' ? 'concorrenciaTec' : comumObj ? 'pregao' : 'concorrencia';
  return { principal, opcoes, alertas, limite: lim, total, publicacao: prazoPublicacao(tipo, d.comum, lic), licitacao: lic };
}

/* Glossário rápido para a aba "Guia" */
const GLOSSARIO = [
  ['Dispensa de licitação', 'A competição é possível, mas a lei permite contratar sem licitar (por valor baixo, emergência etc.). Art. 75.'],
  ['Inexigibilidade', 'A competição é inviável (só um fornecedor, artista, notória especialização, imóvel específico, credenciamento). Art. 74.'],
  ['Pregão', 'Modalidade para bens e serviços comuns; vence o menor preço ou o maior desconto. Art. 6º, XLI.'],
  ['Concorrência', 'Modalidade para obras, serviços especiais e de engenharia não comuns. Art. 6º, XXXVIII.'],
  ['Bem ou serviço comum', 'Aquele cujo padrão de desempenho e qualidade pode ser definido de forma objetiva no edital, por especificações usuais de mercado. Art. 6º, XIII.'],
  ['Fracionamento', 'Dividir uma contratação para fugir do limite de dispensa ou da modalidade correta. Vedado (art. 75, § 1º).'],
  ['DFD', 'Documento de Formalização da Demanda: o pedido formal da área que precisa.'],
  ['ETP', 'Estudo Técnico Preliminar: mostra o problema, as soluções possíveis e a escolhida. Art. 18, § 1º.'],
  ['Termo de Referência', 'Documento que descreve o objeto, quantidades, prazos e condições. Art. 6º, XXIII.'],
  ['PNCP', 'Portal Nacional de Contratações Públicas, onde os atos devem ser divulgados. Art. 174.'],
  ['Ata de Registro de Preços', 'Registra preços para contratações futuras, conforme a necessidade. Arts. 82 a 86.'],
  ['Plano de Contratações Anual (PCA)', 'Lista do que o órgão pretende contratar no ano, feita com antecedência para planejar e evitar contratações picadas. Art. 12, VII.'],
  ['Contratação estratégica', 'Contratação planejada, prioritária ou de grande impacto. Usa a mesma forma de contratar, com planejamento mais cuidadoso (ETP completo, riscos, demanda do ano inteiro).'],
  ['Prazo de referência', 'Tempo que cada forma de contratar costuma levar na Prefeitura. Não está na lei; o gerente ajusta conforme a realidade.']
];

/* ---------- Minuta de justificativa (modelo para o processo) ---------- */
/* Gera um texto-base. Trechos entre [colchetes] devem ser completados pelo servidor. */
function gerarJustificativa(d, r, rota) {
  const R = ROTAS[rota];
  const t = TIPOS_OBJETO.find(x => x.id === d.tipo);
  const objeto = d.descricao ? d.descricao : '[descrever o objeto]';
  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const base = baseDe(rota, d.tipo);
  const L = [];
  L.push('JUSTIFICATIVA DA FORMA DE CONTRATAÇÃO');
  L.push('');
  L.push(`Objeto: ${objeto} (${t ? t.titulo.toLowerCase() : ''}).`);
  L.push(`Valor estimado: ${fmt(d.valor)}, conforme pesquisa de preços realizada nos termos do art. 23 da Lei nº 14.133/2021 [indicar fontes].`);
  L.push(`Enquadramento: ${R.nome} — ${base}.`);
  L.push('');
  const par = {
    dispensaValor: () => {
      const inc = t && t.limite === 'I' ? 'I' : 'II';
      L.push(`Considerando que o valor estimado da contratação${d.somaAno ? `, somado às despesas de mesma natureza já realizadas no exercício por esta unidade gestora (${fmt(d.somaAno)}), totaliza ${fmt(r.total)} e` : ''} não ultrapassa o limite de ${fmt(r.limite)} fixado no art. 75, ${inc}, da Lei nº 14.133/2021, atualizado pelo ${LIMITES.fonte.split(' (')[0]}, a contratação enquadra-se na hipótese de dispensa de licitação em razão do valor.`);
      L.push('');
      L.push('Para fins do art. 75, § 1º, declara-se que foi considerado o somatório do que foi despendido no exercício financeiro pela unidade gestora com objetos de mesma natureza, não havendo fracionamento de despesa.');
      L.push('');
      L.push('Em atenção ao art. 75, § 3º, a contratação será [foi] precedida de divulgação de aviso em sítio eletrônico oficial pelo prazo mínimo de 3 (três) dias úteis, para obtenção de propostas adicionais, sendo selecionada a proposta mais vantajosa.');
    },
    dispensaEmerg: () => {
      L.push('Considerando a ocorrência de [descrever o fato e a data], que caracteriza situação de emergência, uma vez que a demora no atendimento pode ocasionar prejuízo ou comprometer a continuidade dos serviços públicos e a segurança de pessoas, obras, serviços, equipamentos e outros bens, a contratação enquadra-se no art. 75, VIII, da Lei nº 14.133/2021.');
      L.push('');
      L.push('A contratação limita-se ao necessário para o atendimento da situação, com conclusão no prazo máximo de 1 (um) ano contado da data da ocorrência, vedadas a prorrogação e a recontratação da mesma empresa com base nesta hipótese. Paralelamente, serão adotadas as providências para a conclusão do processo licitatório (art. 75, § 6º).');
    },
    dispensaDeserta: () => {
      L.push('Considerando que a licitação [identificar processo/edital], realizada em [data], há menos de 1 (um) ano, foi [deserta/fracassada], e que serão mantidas todas as condições definidas no respectivo edital, a contratação enquadra-se no art. 75, III, da Lei nº 14.133/2021.');
    },
    inexExclusivo: () => {
      L.push('Considerando que o objeto somente pode ser fornecido por [nome do fornecedor], conforme [atestado/contrato/declaração] de exclusividade juntado aos autos, cuja veracidade foi confirmada junto a [entidade emissora] (Súmula TCU nº 255), resta caracterizada a inviabilidade de competição, nos termos do art. 74, I e § 1º, da Lei nº 14.133/2021.');
      L.push('');
      L.push('Registra-se que a especificação do objeto não decorre de preferência por marca, mas de [justificativa técnica].');
    },
    inexTecnico: () => {
      L.push('Considerando que o serviço de [descrever] constitui serviço técnico especializado de natureza predominantemente intelectual (art. 6º, XVIII) e que [nome do contratado] detém notória especialização, comprovada por [desempenho anterior, estudos, experiências, publicações, equipe técnica], sendo seu trabalho essencial e reconhecidamente adequado à plena satisfação do objeto, a contratação enquadra-se no art. 74, III e § 3º, da Lei nº 14.133/2021.');
    },
    inexArtista: () => {
      L.push('Considerando que [nome do artista] é profissional do setor artístico consagrado pela crítica especializada ou pela opinião pública, conforme [documentos], e que a contratação se dá [diretamente/por meio de empresário exclusivo com representação permanente e contínua], a contratação enquadra-se no art. 74, II e § 2º, da Lei nº 14.133/2021.');
    },
    inexImovel: () => {
      L.push('Considerando que as características de instalações e de localização tornam necessária a escolha do imóvel situado em [endereço], conforme avaliação prévia [laudo], certificação de inexistência de imóveis públicos vagos e disponíveis que atendam ao objeto, e justificativas que demonstram a singularidade do imóvel, a contratação enquadra-se no art. 74, V e § 5º, da Lei nº 14.133/2021.');
    },
    credenciamento: () => {
      L.push('Considerando que é vantajosa para a Administração a contratação paralela e não excludente de todos os interessados que atendam aos requisitos, com valor previamente definido, a contratação será realizada por credenciamento, nos termos dos arts. 74, IV, e 79 da Lei nº 14.133/2021.');
    },
    pregao: () => {
      L.push('Considerando que o objeto possui padrões de desempenho e qualidade que podem ser objetivamente definidos no edital, por meio de especificações usuais de mercado, caracterizando-se como bem/serviço comum (art. 6º, XIII), a contratação será realizada por licitação na modalidade pregão, preferencialmente na forma eletrônica, com critério de julgamento [menor preço/maior desconto] (arts. 6º, XLI, 17, § 2º, e 29 da Lei nº 14.133/2021).');
      L.push('');
      L.push(`O edital será divulgado com antecedência mínima de ${r.publicacao.dias} dias úteis (${r.publicacao.ref}).`);
    },
    concorrencia: () => {
      L.push(`Considerando que o objeto ${d.tipo === 'obra' ? 'constitui obra' : 'não se caracteriza como bem ou serviço comum'}, a contratação será realizada por licitação na modalidade concorrência (arts. 6º, XXXVIII, e 29 da Lei nº 14.133/2021), com critério de julgamento [indicar].`);
      L.push('');
      L.push(`O edital será divulgado com antecedência mínima de ${r.publicacao.dias} dias úteis (${r.publicacao.ref}).`);
    },
    concorrenciaTec: () => {
      L.push(`Considerando que o objeto constitui serviço técnico especializado de natureza predominantemente intelectual, para o qual não se aplica a modalidade pregão (art. 29, parágrafo único), a contratação será realizada por concorrência com julgamento por [técnica e preço/melhor técnica] (arts. 36, § 1º, e 37, § 2º, da Lei nº 14.133/2021).`);
    }
  };
  (par[rota] || (() => {}))();
  L.push('');
  if (d.estrategica === 'sim') {
    L.push('Trata-se de contratação estratégica para a Administração, prevista no Plano de Contratações Anual [indicar o item], cujo planejamento considerou a demanda de todo o exercício e os riscos envolvidos (arts. 12, VII, e 18, X, da Lei nº 14.133/2021).');
    L.push('');
  }
  if (rota !== 'pregao' && rota !== 'concorrencia' && rota !== 'concorrenciaTec') {
    L.push('O processo foi instruído com os documentos exigidos pelo art. 72 da Lei nº 14.133/2021, inclusive a razão da escolha do contratado e a justificativa de preço, e o ato que autoriza a contratação direta será divulgado em sítio eletrônico oficial (art. 72, parágrafo único).');
    L.push('');
  }
  L.push(`Curitiba, ${hoje}.`);
  L.push('');
  L.push('[Nome do servidor]');
  L.push('[Cargo / matrícula]');
  return L.join('\n');
}

/* ---------- Contratação estratégica ----------
   Mostrada quando a pessoa diz que a contratação é estratégica (planejada,
   prioritária ou de grande impacto). O gerente pode editar no app. */
const ESTRATEGICA = {
  titulo: 'Contratação estratégica',
  texto: 'Contratação prevista no planejamento da Prefeitura, prioritária ou de grande impacto para o serviço público. A forma de contratar é a mesma, mas o planejamento precisa ser mais cuidadoso. Confira os pontos abaixo.',
  pontos: [
    ['Plano de Contratações Anual (PCA)', 'Confira se a contratação está prevista no PCA do órgão. Se não estiver, justifique a inclusão.', 'art. 12, VII'],
    ['Estudo Técnico Preliminar completo', 'Não dispense o ETP: mostre a necessidade, as soluções do mercado, as quantidades e por que a solução escolhida é a melhor.', 'art. 18, § 1º'],
    ['Análise de riscos', 'Faça o mapa de riscos e, se couber, a matriz de alocação de riscos no edital e no contrato.', 'art. 18, X; art. 22'],
    ['Demanda do ano inteiro', 'Planeje a quantidade total do exercício, para não contratar em partes e cair no fracionamento.', 'art. 75, § 1º'],
    ['Registro de preços', 'Se a demanda é frequente ou incerta, avalie a Ata de Registro de Preços.', 'arts. 82 a 86'],
    ['Contrato de longa duração', 'Serviços e fornecimentos contínuos podem ter vigência de até 5 anos, prorrogável até 10, se for vantajoso.', 'arts. 106 e 107'],
    ['Gestão e fiscalização', 'Designe gestor e fiscal capacitados e defina no termo de referência como o resultado será medido.', 'art. 7º; art. 117']
  ]
};

/* Recado do gerente na tela inicial (vazio = sem recado). Editável no app. */
const RECADO = { texto: '' };

/* Nomes dos prazos de referência, para a tela de edição do gerente */
const NOMES_PRAZO = {
  dispensaValor: 'Dispensa por valor', dispensaEmerg: 'Dispensa emergencial', dispensaDeserta: 'Dispensa (licitação deserta ou fracassada)',
  inexigibilidade: 'Inexigibilidade', credenciamento: 'Credenciamento', pregao: 'Pregão',
  concorrencia: 'Concorrência', concorrenciaTec: 'Concorrência (técnica e preço)'
};
