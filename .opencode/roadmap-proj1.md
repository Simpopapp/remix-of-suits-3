# Roadmap — Verdict English

## Fase 1 — Fundação, marca e currículo
- [x] Tipar e incorporar os 300 itens do anexo com tradução, exemplo, uso, categoria, nível e registro.
- [x] Criar tokens visuais, marca Verdict, favicon, shell e navegação responsiva.
- [x] Substituir o placeholder por uma home editorial com ações reais.
- [x] Criar rotas públicas previstas para evitar navegação quebrada.
Gates: 300 entradas verificadas em teste (200 palavras + 100 itens multi-palavra); build OK; home e rotas renderizadas; anexo preservado.

## Fase 2 — Biblioteca e método
- [x] Implementar busca normalizada, filtros combináveis, ordenação e URL de estado.
- [x] Adicionar detalhes, exemplos e pronúncia `en-US` com fallback.
- [x] Criar página de método com rotina e explicação das estratégias.
- [x] Garantir estados vazios, limpeza de filtros e uso móvel.
Gates: busca por “leverage” e detalhe verificados; categoria + tipo retornaram 30 termos jurídicos; voz sem erro de SSR; navegação exercitada.

## Fase 3 — Motor de estudo adaptativo
- [x] Implementar configuração, seleção de fila, flashcards e quiz contextual.
- [x] Implementar SM-2 adaptado, reforço único de erros e cálculo de resultado.
- [x] Adicionar testes para seleção, intervalos, precisão e reforço.
- [x] Entregar tela de resultado e nova sessão sem reload.
Gates: 11 testes verdes; sessão de 5 cartões com 1 reforço e 80% de precisão; 5 questões com feedback; atalhos 1–4 verificados.

## Fase 4 — Conta, persistência e painel
- [x] Habilitar Lovable Cloud e criar migração com tabelas, grants, RLS, policies e índices.
- [x] Implementar e-mail/senha, Google, Lovable, layout autenticado e logout com limpeza de cache.
- [x] Persistir estados, sessões e eventos do usuário autenticado.
- [x] Criar painel com meta, devidos, atividade e domínio derivados de dados reais.
Gates: rota protegida redirecionou; 5 respostas salvas em conta temporária; painel recarregou 5/300, 100% e 1 sessão; logout verificado; linter sem problemas.

## Fase 5 — Verificação integral e acabamento
- [x] Revisar acessibilidade, foco, idioma, movimento reduzido e overflow móvel.
- [x] Exercitar home, biblioteca, filtros, detalhe, estudo, autenticação e proteção no browser.
- [x] Corrigir erros de tipo, runtime e console encontrados.
- [x] Atualizar roadmap e reportar limites externos restantes.
Gates: build OK; lint com 0 erros; 11 testes verdes; 12 checks de browser verdes; mobile sem overflow e menu visível; nenhuma tarefa executável pendente.
