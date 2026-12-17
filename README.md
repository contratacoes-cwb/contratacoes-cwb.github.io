# Rota Certa — Assistente de Contratações

**https://rotacerta-cwb.github.io**

O Rota Certa diz qual é a **forma certa de contratar** pela Lei 14.133/2021: dispensa por valor, dispensas especiais, inexigibilidade, pregão ou concorrência. Você informa o objeto, a natureza e o valor estimado, e ele mostra:

- a forma **mais compatível** com o caso, e a **compatibilidade de todas as outras**, cada uma com o **porquê** e a base legal;
- o **passo a passo** (etapas que dá para marcar), os **riscos** e os **fundamentos** (lei e jurisprudência);
- a **minuta da justificativa**, pronta para copiar para o processo;
- um alerta de **fracionamento** quando a soma do ano passa do limite.

Também tem consulta rápida, simulador de valores, guia com os valores do ano e histórico no próprio aparelho. Funciona sem internet depois do primeiro acesso e tem tema claro e escuro.

Desenvolvido por Carlos Marcelo · © 2026

## Instalar

| Onde | Como |
|---|---|
| **PC** | No Chrome ou no Edge, botão **Instalar app** no topo do site. Ou use o instalador `INSTALAR Rota Certa.cmd`. |
| **Android** | Botão **Instalar app** no Chrome, ou o arquivo `Rota Certa.apk`. |
| **iPhone/iPad** | No Safari: **Compartilhar → Adicionar à Tela de Início**. Ou o perfil `Rota Certa.mobileconfig`. |

As atualizações chegam sozinhas para todo mundo: ninguém precisa reinstalar.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `regras.js` | **Valores da lei, prazos médios, passos, riscos, jurisprudência e minutas.** É o arquivo para atualizar todo ano. |
| `app.js` | As telas |
| `styles.css` | O visual institucional (branco e azul, tema claro e escuro) |
| `index.html` | A página, os ícones e a prévia do link |
| `sw.js` | Atualização automática e modo offline |
| `manifest.webmanifest` e os ícones `icon-*.png` | O que deixa o site instalável como app |
| `.well-known/assetlinks.json` | Liga o app Android a este site (sem barra de endereço) |
| `404.html` | Página para endereço errado |
| `og.jpg` | Imagem da prévia quando o link é compartilhado |

## Como atualizar

1. Altere o arquivo. Por exemplo: os valores do ano seguinte em `regras.js`, no bloco `LIMITES` (`ano`, `fonte` e os valores).
2. Em `sw.js`, aumente a versão, por exemplo de `'1.1.2'` para `'1.1.3'`.
3. Aqui no GitHub, clique em **Add file → Upload files**, envie os arquivos alterados e clique em **Commit changes**.

Em cerca de 1 minuto o site atualiza. Quem já tem o app aberto vê o aviso **"Nova versão do Rota Certa disponível — Atualizar agora"**.

> **Todo início de ano:** o Governo Federal atualiza os limites pelo IPCA-E (art. 182 da Lei 14.133). Os valores de 2026 seguem o Decreto nº 12.807/2025.

## Aviso

Esta é uma ferramenta de apoio à decisão. Ela não substitui a análise da área de compras nem o parecer jurídico (art. 53 da Lei 14.133/2021).
