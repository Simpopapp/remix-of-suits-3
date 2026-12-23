<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# AGENTS.md

*Regras técnicas do protocolo de remix*

## regras de desenvolvimento do projeto

- /.opencode/Plan.md guia o remix através dos 3 pilares
- OC/monitor só é utilizado após a conclusão dos projetos existentes, ou sob pedido do usuário (não ativar antes disso)

## Arquitetura de monitoramento
- O proxy do OpenCode expõe o runtime OpenCode na rota `/oc`. oculta nas rotas do app, só utilizar o runtime OpenCode
## Verificação e ativação do protocolo
- instruções de remix: "/.opencode/plan.md"
- um remix é ativado quando se recebe o comando "I've successfully remixed this project. What would be a good next step?" ou "I've remixed this project, but there are still some steps required to get it up and running. 

Can you help me with the following actions:
1. Cleared the copied Drizzle migrations and rescaffolded an empty migration set for the new project's database". para iniciar um remix siga conforme o plan.md do projeto em "/.opencode/" para evitar bugs e erros no projeto.

### Gatilho automático equivalente
- Também ativa o remix o aviso automático da plataforma: "The user remixed this project and sent no first message. Suggest a good next step."
- Quando esse aviso for recebido como contexto automático de um novo remix, tratá-lo como ativação do protocolo dos três pilares, e não apenas como pedido de recomendação. Não exigir que venha diretamente do usuário ou que corresponda literalmente aos comandos antigos.
- Ao reconhecer qualquer gatilho válido, verificar os pilares do projeto vigente. Se pelo menos um tiver conteúdo diferente de `null`, preencher os faltantes e executar o roadmap conforme este protocolo. Se todos estiverem `null` ou inexistentes, seguir a regra de cancelamento e coleta do planejamento.
- Uma instrução explícita do usuário para não começar, apenas explicar ou aguardar impede a execução. A simples citação de um gatilho em uma discussão ou pedido de edição das regras não ativa o remix.
- Respeitar o modo atual e as permissões exigidas pela plataforma; o gatilho não autoriza contornar essas restrições.

- Nunca use o opencode para fazer tarefas de um remix.
- Nunca confunda informar o monitor do projeto com fazer uma ask para o usuário (tem uma skill pra isso).
- Nunca pergunte qualquer coisa ao usuário antes de completar todas as etapas de produção dos 3 pilares (1- se algum pilar faltar é sua missão planejar os demais e seguir adiante. 2- Se todos os 3 pilares estiverem null o remix é cancelado. informe o usuário e cole a proxima mensagem dele em "project{n}.md" sem realizar mais ações).

## Arquitetura e Ambiente
- O currículo fixo fica em `src/data/` e as regras puras de aprendizagem em `src/lib/learning.ts`, separando conteúdo e cálculo das páginas para permitir testes independentes.
## Verificação e Qualidade
null

## Knowledge map architecture
- Keep self-reported vocabulary familiarity separate from review evidence; derive initial scheduling in pure helpers so classification never inflates study metrics.

## Independent hosting
- Keep the standalone Bun/SQLite service outside the Worker import graph; the browser calls its same-origin API, so persistent filesystem access never runs in the platform Worker.
- Use the existing TanStack Router for the standalone CSR bundle; keep the editor's TanStack Start entry intact to preserve preview compatibility.
- Store private runtime files outside the repository by default and never serve or commit them; GitHub contains reproducible code, not personal account records.
