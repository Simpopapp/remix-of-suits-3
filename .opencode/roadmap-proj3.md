# Roadmap — Projeto 3: Independência da nuvem

## Fase 1 — Contratos e planejamento
- [x] Confirmar planejamento e inventariar dependências da nuvem.
- [x] Completar PRD, contratos e estratégia de hospedagem própria.
Gates: planejamento existente; contratos verificados no código; PRD de 707 linhas.

## Fase 2 — Serviço local protegido
- [x] Implementar contas, sessões privadas e SQLite em arquivo.
- [x] Preservar revisões, histórico e classificação com escrita atômica.
- [x] Testar isolamento, autenticação, validação e persistência.
Gates: 16 testes próprios verdes, com 74 assertions; isolamento, atomicidade, reabertura e pasta privada verificados.

## Fase 3 — Aplicativo independente
- [x] Conectar páginas ao serviço próprio sem armazenamento de progresso no navegador.
- [x] Entregar compilação própria e execução com um comando.
- [x] Remover chamadas externas obrigatórias e documentar operação e backup.
Gates: instalação limpa com frozen lockfile e sem .env; compilação própria passou; cadastro, mapa, estudo e saída exercitados sem rede externa.

## Fase 4 — Verificação e fechamento
- [x] Verificar tipos, testes existentes e fluxos no navegador.
- [x] Verificar cópia limpa sem configuração da nuvem.
- [x] Registrar limites da migração de dados e publicação.
Gates: build OK; tipos próprios sem erros; 35 testes verdes; lint dos arquivos novos sem erros; 8 checkpoints de navegador em 4310 e 8080; desktop 1280px e telefone 390px; backup restaurado com integrity_check OK.

Limites: contêiner Docker e hospedagem pública não foram executados. A revisão independente automática foi dispensada pela plataforma no plano Free. Usuários e histórico da nuvem não são código e não serão publicados no GitHub. Exportação histórica depende de exportação autorizada do proprietário. Hospedagem própria requer Bun e disco persistente; publicação Lovable não executa o serviço SQLite.
