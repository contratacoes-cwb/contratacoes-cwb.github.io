# App Android do Rota Certa

O código está em `codigo-android.zip` (descompacte para usar).

App nativo (sem navegador). Os arquivos do site vão **dentro** do APK, então ele abre
sem internet desde a primeira vez. Com internet, ele busca a versão mais nova do site
e guarda uma cópia no celular; a planilha do gerente continua sincronizando.

## Quando precisa gerar um APK novo?

Quase nunca. Mudanças no site chegam sozinhas no app. Só gere de novo para mudar o
ícone, o nome, ou para atualizar a cópia que vem embutida (para quem instala sem internet).

## Como gerar

1. Aumente `VERSAO_CODIGO` e `VERSAO_NOME` em `gerar_apk.py`.
2. Rode (com JDK 17 e Android build-tools 35 / platform 35 na pasta de ferramentas):

       python gerar_apk.py --ferramentas PASTA --site .. --chave rotacerta.jks --senha SENHA --saida ../downloads/Rota-Certa-Android.apk

A chave `rotacerta.jks` **não** fica no GitHub. Use sempre a mesma chave, senão o
Android não instala a atualização por cima.
