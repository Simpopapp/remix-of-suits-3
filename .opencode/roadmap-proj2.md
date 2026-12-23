# Roadmap — Projeto 2: Mapa de conhecimento

## Fase 1 — Contrato e adaptação
- [x] Completar PRD a partir do planejamento existente.
- [x] Criar classificação privada sem alterar o histórico de estudo.
- [x] Implementar e testar prioridade e intervalos de autoavaliação.
Gates: PRD de 561 linhas; migração aplicada; 8 testes do mapa verdes; RLS ativa com 4 políticas por proprietário.

## Fase 2 — Experiência de classificação
- [x] Criar página com cartões, gestos, teclado e botões equivalentes.
- [x] Adicionar revelação, pronúncia, desfazer e adiamento.
- [x] Salvar cada escolha e permitir retomada e reclassificação.
Gates: navegador confirmou salvar, recarregar, retomar, desfazer e restaurar classificação anterior; gestos nas 3 direções verificados.

## Fase 3 — Integração da experiência
- [x] Oferecer mapa no começo do estudo sem bloquear sessão.
- [x] Manter mapa acessível na navegação e no painel.
- [x] Adaptar fila sem inflar domínio, precisão ou histórico.
Gates: navegador confirmou desconhecido como primeiro item da sessão; testes excluem conhecidos e familiares ainda não devidos; painel separa autoavaliação.

## Fase 4 — Qualidade e fechamento
- [x] Verificar tipos, testes e segurança.
- [x] Exercitar desktop, telefone, gestos e persistência no navegador.
- [x] Registrar evidências e limites externos.
Gates: build OK; 19 testes verdes; lint com 0 erros (7 avisos preexistentes); 11 verificações de navegador; telefone 390px sem overflow.

Limites externos: publicação não executada; gestos verificados por ponteiro simulado no navegador, não em dispositivo físico. Testes autenticados usam conta temporária, não a conta do proprietário. Monitor dispensado conforme protocolo.
