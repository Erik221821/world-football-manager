# Hooks do projeto

Para ativar os hooks desta pasta, rode uma vez neste clone:

```
git config core.hooksPath .githooks
```

Recomendado tambem, para o historico ficar limpo quando duas pessoas
trabalham na mesma branch:

```
git config pull.rebase true
git config rebase.autoStash true
```

## pre-push

Antes de cada push, faz um `fetch` e cancela o envio se a branch do remoto
tiver commits que voce ainda nao baixou, listando quais sao. Assim o push
nunca e rejeitado no meio do trabalho: e so rodar
`git pull --rebase && git push`.
