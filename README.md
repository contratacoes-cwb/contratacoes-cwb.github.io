# Rota Certa — Assistente de Contratações

**https://contratacoes-cwb.github.io**

O Rota Certa diz qual é a **forma certa de contratar** pela Lei 14.133/2021: dispensa por valor, dispensas especiais, inexigibilidade, pregão ou concorrência. Você informa o objeto, a natureza e o valor estimado, e ele mostra:

- a forma **mais compatível** com o caso, e a **compatibilidade de todas as outras**, cada uma com o **porquê** e a base legal;
- o **passo a passo** (etapas que dá para marcar), os **riscos** e os **fundamentos** (lei e jurisprudência);
- a **minuta da justificativa**, pronta para copiar para o processo;
- um alerta de **fracionamento** quando a soma do ano passa do limite;
- orientações extras quando a contratação é **estratégica** (planejada no PCA, prioritária ou de grande impacto).

Quem quiser pode, como opção a mais, **enviar a consulta para observação do gerente**. A resposta chega no próprio app, em *Minhas consultas*.

Também tem consulta rápida, simulador de valores, guia com os valores do ano e histórico no próprio aparelho. Funciona sem internet depois do primeiro acesso e tem tema claro e escuro.

Desenvolvido por Carlos Marcelo · © 2026

## Instalar

| Onde | Como |
|---|---|
| **Android** | App de verdade: [`downloads/Rota-Certa-Android.apk`](downloads/Rota-Certa-Android.apk). Abre sem navegador e sem barra de endereço, e funciona **sem internet desde a primeira vez** (o app já vem com tudo dentro). |
| **PC** | Instalador [`downloads/Instalar-Rota-Certa-PC.exe`](downloads/Instalar-Rota-Certa-PC.exe): dois cliques e pronto (cria o ícone na Área de Trabalho e no Menu Iniciar; para remover, use "Aplicativos instalados" do Windows). Ou, no Chrome/Edge, botão **Instalar app** no topo do site. |
| **iPhone/iPad** | No Safari: **Compartilhar → Adicionar à Tela de Início**. Ou o perfil [`downloads/Rota-Certa-iPhone.mobileconfig`](downloads/Rota-Certa-iPhone.mobileconfig). |

As atualizações chegam sozinhas para todo mundo: ninguém precisa reinstalar.

**Sem internet:** o app Android funciona offline sempre. No PC e no iPhone, funciona offline depois de abrir uma vez com internet. Sem internet, só o que depende da planilha (enviar consulta ao gerente, Área do gerente) espera a internet voltar; o resto funciona normalmente com a última versão guardada.

> Quem tinha o app Android antigo (o que abria como link) deve **desinstalá-lo** e instalar o novo APK.

## Área do gerente

No rodapé do site, **Área do gerente** (com senha). Lá o gerente:

- vê as **consultas enviadas para observação** e responde cada uma (quem enviou vê a resposta no app);
- edita, sem programar, o **recado da tela inicial**, a **contratação estratégica**, os **prazos de referência**, os **limites de valor do ano** e o texto de cada **forma de contratar** (resumo, passo a passo, boas práticas, riscos e jurisprudência).

O que ele salva vale na hora para todos, no site e nos apps. Os dados ficam numa planilha Google ("Rota Certa — Dados"), com histórico de cada alteração. A senha do gerente fica na aba **Config** dessa planilha.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `regras.js` | **Valores padrão** da lei, prazos de referência, passos, riscos, jurisprudência, contratação estratégica e minutas. (O gerente pode mudar quase tudo isso pela Área do gerente.) |
| `app.js` | As telas |
| `servidor.js` | A ligação com a planilha Google (conteúdo editado pelo gerente e consultas para observação) |
| `gerente.js` | A Área do gerente |
| `styles.css` | O visual institucional (branco e azul, tema claro e escuro) |
| `index.html` | A página, os ícones e a prévia do link |
| `sw.js` | Atualização automática e modo offline |
| `manifest.webmanifest` e os ícones `icon-*.png` | O que deixa o site instalável como app |
| `404.html` | Página para endereço errado |
| `brasao.png` | Brasão de Curitiba (guardado aqui para funcionar sem internet) |
| `downloads/` | APK do Android, instalador do PC e perfil do iPhone |
| `codigo-android/` | Código do app Android (`codigo-android.zip`) e como gerar o APK |
| `codigo-pc/` | Código do instalador do PC (`RotaCerta.cs`); o jeito de compilar está no começo do arquivo |
| `og.jpg` | Imagem da prévia quando o link é compartilhado |

## Como atualizar

**Textos, prazos e limites do ano:** pela **Área do gerente**, no próprio site. Não precisa mexer em arquivo.

**Mudanças no programa:**

1. Altere o arquivo.
2. Em `sw.js`, aumente a versão, por exemplo de `'1.2.0'` para `'1.2.1'`.
3. Aqui no GitHub, clique em **Add file → Upload files**, envie os arquivos alterados e clique em **Commit changes**.

Em cerca de 1 minuto o site atualiza (e o app Android pega a mudança sozinho na próxima vez que abrir com internet). Quem já tem o app aberto vê o aviso **"Nova versão do Rota Certa disponível — Atualizar agora"**.

> **Todo início de ano:** o Governo Federal atualiza os limites pelo IPCA-E (art. 182 da Lei 14.133). Os valores de 2026 seguem o Decreto nº 12.807/2025. Em janeiro, atualize em **Área do gerente → Editar conteúdo → Limites de valor do ano**.

## Aviso

Esta é uma ferramenta de apoio à decisão. Ela não substitui a análise da área de compras nem o parecer jurídico (art. 53 da Lei 14.133/2021).
