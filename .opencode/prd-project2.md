# PRD — Projeto 2: Mapa de conhecimento

## Fonte de verdade
Planejamento: `.opencode/project2.md`.
O projeto 1 tem roadmap concluído; este projeto acrescenta classificação inicial.
O currículo existente contém 300 itens e IDs estáveis.
A estrutura atual usa TanStack Start e Lovable Cloud.
As revisões atuais vivem em learning_states; sessões e respostas ficam separadas.
O novo mapa não substitui a prática de recuperação ativa.

## Ordem de entrega
1. Definir contrato, persistência e regras puras.
2. Entregar interação gestual e recuperação de erros.
3. Integrar estudo, navegação e painel.
4. Executar testes, revisão de segurança e navegador.
5. Fechar gates e registrar limites reais.

## Decisões técnicas
Uma tabela independente conserva origem de autoavaliação.
A fila recebe classificações como parâmetro opcional.
Estados sintéticos não são persistidos como estudo real.
Chamadas protegidas usam middleware existente.
O currículo é autoridade de validação de IDs.
Não usar OpenCode nem monitor neste remix.
Não criar timers, jobs, notificações ou serviços externos.
Não alterar login, provedores ou a organização do currículo.

## Requisito 01: Escopo

### Resultado esperado
Classificar os 300 itens existentes em três níveis de familiaridade.
### Implementação
Usar os IDs e o conteúdo do currículo fixo.
### Limite de comportamento
Não criar palavras artificiais nem trocar traduções.
### Critério de aceite
O fluxo de escopo deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 02: Sinal de conhecimento

### Resultado esperado
Separar autoavaliação de desempenho comprovado.
### Implementação
Persistir em vocabulary_familiarity, não em study_events.
### Limite de comportamento
Não aumentar precisão, sequência ou sessões ao deslizar.
### Critério de aceite
O fluxo de sinal de conhecimento deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 03: Não sei

### Resultado esperado
Priorizar itens desconhecidos na próxima sessão.
### Implementação
Criar estado efetivo devido agora para itens sem revisão real.
### Limite de comportamento
A dificuldade representa uma oportunidade, não uma falha.
### Critério de aceite
O fluxo de não sei deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 04: Mais ou menos

### Resultado esperado
Reduzir frequência sem excluir o item.
### Implementação
Programar primeira recuperação em três dias.
### Limite de comportamento
Depois de resposta real, respeitar repetição espaçada.
### Critério de aceite
O fluxo de mais ou menos deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 05: Já sei

### Resultado esperado
Retirar o item da prática imediata sem abandoná-lo.
### Implementação
Programar checagem de manutenção em trinta dias.
### Limite de comportamento
A classificação não certifica domínio.
### Critério de aceite
O fluxo de já sei deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 06: Histórico anterior

### Resultado esperado
Preservar resultados e intervalos de revisões reais.
### Implementação
Usar learning_states como autoridade quando existir.
### Limite de comportamento
Reclassificação não apaga lapsos nem desempenho.
### Critério de aceite
O fluxo de histórico anterior deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 07: Fila normal

### Resultado esperado
Não preencher sessões com classificados ainda não devidos.
### Implementação
Filtrar antes de selecionar e limitar a fila.
### Limite de comportamento
Permitir sessão menor e explicar ausência de itens.
### Critério de aceite
O fluxo de fila normal deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 08: Não classificados

### Resultado esperado
Manter estudo disponível antes de concluir o mapa.
### Implementação
Incluir não classificados como novos.
### Limite de comportamento
O usuário não precisa classificar todos os itens.
### Critério de aceite
O fluxo de não classificados deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 09: Retomada

### Resultado esperado
Mostrar primeiro item ainda não classificado.
### Implementação
Derivar posição dos IDs salvos e ordem determinística.
### Limite de comportamento
Não depender de armazenamento local.
### Critério de aceite
O fluxo de retomada deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 10: Privacidade

### Resultado esperado
Cada usuário acessa só suas classificações.
### Implementação
Aplicar RLS e autenticação em toda função de leitura e escrita.
### Limite de comportamento
Nunca confiar no user_id enviado pelo navegador.
### Critério de aceite
O fluxo de privacidade deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 11: Validação

### Resultado esperado
Aceitar apenas IDs do currículo e níveis previstos.
### Implementação
Validar dados com Zod e catálogo antes de salvar.
### Limite de comportamento
Recusar valores inválidos sem alteração de dados.
### Critério de aceite
O fluxo de validação deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 12: Persistência

### Resultado esperado
Confirmar cada escolha antes de avançar.
### Implementação
Upsert pela chave composta user_id,item_id.
### Limite de comportamento
Falha mantém o mesmo cartão e exibe nova tentativa.
### Critério de aceite
O fluxo de persistência deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 13: Concorrência

### Resultado esperado
Evitar duas escolhas sobre o mesmo cartão em voo.
### Implementação
Usar trava síncrona e estado pendente.
### Limite de comportamento
Desativar botões e atalhos durante a gravação.
### Critério de aceite
O fluxo de concorrência deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 14: Desfazer

### Resultado esperado
Reverter a última escolha e trazer o cartão de volta.
### Implementação
Restaurar classificação anterior ou apagar a nova linha.
### Limite de comportamento
Só avançar a interface após confirmação da reversão.
### Critério de aceite
O fluxo de desfazer deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 15: Reclassificar

### Resultado esperado
Permitir revisão do mapa já preenchido.
### Implementação
Modo de revisão percorre todos os itens sem apagar registros.
### Limite de comportamento
A escolha atual fica visível antes de sua substituição.
### Critério de aceite
O fluxo de reclassificar deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 16: Pular item

### Resultado esperado
Adiar item sem inventar uma classificação.
### Implementação
Guardar adiamento somente na rodada corrente.
### Limite de comportamento
Ao retornar, o item continua pendente.
### Critério de aceite
O fluxo de pular item deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 17: Pular etapa

### Resultado esperado
Ir ao estudo sem concluir autoavaliação.
### Implementação
Oferecer link direto em toda fase da classificação.
### Limite de comportamento
Não exigir percentual mínimo.
### Critério de aceite
O fluxo de pular etapa deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 18: Visitante

### Resultado esperado
Oferecer demonstração sem prometer salvamento.
### Implementação
Manter escolhas de demonstração somente na memória da página.
### Limite de comportamento
Orientar a entrar antes de classificar para uso real.
### Critério de aceite
O fluxo de visitante deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 19: Entrada inicial

### Resultado esperado
Oferecer mapa no início da configuração de estudo.
### Implementação
Criar convite contextual visível e dispensável.
### Limite de comportamento
Não bloquear início de sessão.
### Critério de aceite
O fluxo de entrada inicial deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 20: Entrada permanente

### Resultado esperado
Disponibilizar mapa no menu desktop e móvel.
### Implementação
Adicionar link Mapa nas duas navegações.
### Limite de comportamento
Rota pública permite conhecer a proposta.
### Critério de aceite
O fluxo de entrada permanente deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 21: Painel

### Resultado esperado
Exibir resumo independente da autoavaliação.
### Implementação
Adicionar convite e acesso ao mapa.
### Limite de comportamento
Não misturar classificados com itens estudados.
### Critério de aceite
O fluxo de painel deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 22: Gesto direita

### Resultado esperado
Associar movimento horizontal positivo a Já sei.
### Implementação
Usar pointer events com limiar de deslocamento.
### Limite de comportamento
Movimento curto retorna sem salvar.
### Critério de aceite
O fluxo de gesto direita deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 23: Gesto esquerda

### Resultado esperado
Associar movimento horizontal negativo a Não sei.
### Implementação
Comparar deslocamento horizontal e vertical.
### Limite de comportamento
Evitar diagonais ambíguas.
### Critério de aceite
O fluxo de gesto esquerda deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 24: Gesto cima

### Resultado esperado
Associar movimento vertical negativo a Mais ou menos.
### Implementação
Capturar ponteiro no cartão e controlar touch-action.
### Limite de comportamento
Movimento para baixo não classifica.
### Critério de aceite
O fluxo de gesto cima deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 25: Teclado

### Resultado esperado
Disponibilizar as mesmas escolhas por setas.
### Implementação
Interceptar setas apenas durante rodada ativa.
### Limite de comportamento
Ignorar atalhos quando foco está em controle interativo.
### Critério de aceite
O fluxo de teclado deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 26: Botões

### Resultado esperado
Oferecer alternativa completa aos gestos.
### Implementação
Três botões com texto, ícone e direção.
### Limite de comportamento
Nunca depender exclusivamente de cor.
### Critério de aceite
O fluxo de botões deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 27: Revelação

### Resultado esperado
Testar lembrança antes de mostrar tradução.
### Implementação
Ocultar significado até botão Mostrar significado.
### Limite de comportamento
Reiniciar revelação ao trocar de item.
### Critério de aceite
O fluxo de revelação deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 28: Contexto

### Resultado esperado
Oferecer contexto após tentar recordar.
### Implementação
Mostrar tradução, exemplo e tradução do exemplo sob demanda.
### Limite de comportamento
Não apresentar resposta como pista inicial.
### Critério de aceite
O fluxo de contexto deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 29: Pronúncia

### Resultado esperado
Reutilizar recurso de áudio existente.
### Implementação
Usar SpeechButton com termo atual.
### Limite de comportamento
Interação no botão não inicia gesto.
### Critério de aceite
O fluxo de pronúncia deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 30: Apresentação

### Resultado esperado
Adaptar interação de swipe à identidade editorial.
### Implementação
Papel claro, cartões empilhados, marca escura e acento limão.
### Limite de comportamento
Não usar imagens românticas ou linguagem de namoro.
### Critério de aceite
O fluxo de apresentação deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 31: Feedback

### Resultado esperado
Recompensar clareza sem interromper a rodada.
### Implementação
Mostrar contagens e mensagem discreta a cada marco.
### Limite de comportamento
Não abrir modal, confete ou cronômetro de pressão.
### Critério de aceite
O fluxo de feedback deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 32: Progresso

### Resultado esperado
Mostrar quantidade de itens realmente classificados.
### Implementação
Contar IDs válidos distintos em dados persistidos.
### Limite de comportamento
Adiados e demonstração não contam como estudo.
### Critério de aceite
O fluxo de progresso deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 33: Resumo

### Resultado esperado
Apresentar distribuição e próximos movimentos.
### Implementação
Exibir totais Não sei, Mais ou menos e Já sei.
### Limite de comportamento
Explicar periodicidade como decisão inicial, não promessa científica.
### Critério de aceite
O fluxo de resumo deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 34: Conclusão

### Resultado esperado
Dar saída útil quando a rodada terminar.
### Implementação
Oferecer Estudar agora e Revisar classificações.
### Limite de comportamento
Distinguir todos classificados de itens apenas adiados.
### Critério de aceite
O fluxo de conclusão deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 35: Responsividade

### Resultado esperado
Manter controles utilizáveis no telefone.
### Implementação
Limitar largura do cartão e usar grid com min-width zero.
### Limite de comportamento
Não criar overflow horizontal.
### Critério de aceite
O fluxo de responsividade deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 36: Movimento reduzido

### Resultado esperado
Respeitar preferência de reduzir animações.
### Implementação
Usar regras CSS existentes e transições suaves.
### Limite de comportamento
Feedback textual permanece disponível.
### Critério de aceite
O fluxo de movimento reduzido deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 37: Acessibilidade

### Resultado esperado
Identificar cartão, progressão e ações para leitores.
### Implementação
Usar region, heading, labels e aria-live discreto.
### Limite de comportamento
Evitar anúncio de cada pixel do arrasto.
### Critério de aceite
O fluxo de acessibilidade deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 38: Carregamento

### Resultado esperado
Não permitir classificação com dados incompletos.
### Implementação
Mostrar estado de carregamento e alternativa de retorno.
### Limite de comportamento
Consulta autenticada só começa após sessão confirmada.
### Critério de aceite
O fluxo de carregamento deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 39: Erros de leitura

### Resultado esperado
Mostrar recuperação sem substituir dados por vazio.
### Implementação
Oferecer Tentar novamente.
### Limite de comportamento
Não permitir começar rodada após falha de consulta.
### Critério de aceite
O fluxo de erros de leitura deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Requisito 40: Verificação

### Resultado esperado
Exercitar regras e experiência no navegador.
### Implementação
Adicionar testes puros e checar salvar, recarregar, desfazer e gestos.
### Limite de comportamento
Reportar separadamente qualquer limite externo.
### Critério de aceite
O fluxo de verificação deve respeitar resultado, implementação e limite acima.
### Evidência exigida
Teste de regra pura quando há cálculo; navegador quando há interação; consulta quando há controle de acesso.

## Fora de escopo
Publicação automática sem autorização.
Aplicativo nativo e verificação em dispositivo físico.
Avaliação de proficiência certificada.
Geração de currículo ou diagnóstico por IA.
Sincronização em tempo real entre abas.
Migração de contas ou redefinição de credenciais.

## Gates finais
Tipos sem erros após a última alteração.
Testes do motor antigo e do mapa passando.
RLS confirma políticas por proprietário.
Navegação e classificação exercitadas no navegador.
Nenhuma alteração em conteúdo do currículo.

## Evidências de fechamento
Build da última mudança: OK.
Testes: 19 passaram, incluindo 8 de classificação e validação.
Lint: zero erros; sete avisos preexistentes de fast refresh.
Navegador: onze verificações cobrindo os fluxos centrais.
Salvamento, retomada e desfazer: exercitados em conta temporária.
Fila: desconhecido priorizado e conhecidos ainda não devidos excluídos.
Painel: dados do mapa separados dos indicadores de estudo.
Telefone: viewport 390x844 sem overflow horizontal.
Gestos: direita, esquerda e cima exercitados com pointer events.
RLS: ativa; leitura, inserção, alteração e exclusão restritas ao proprietário.
Correção de validação: timestamps com offset retornados pelo banco são aceitos no desfazer.
Sem alterações no currículo ou nos provedores de autenticação.
Monitor: não iniciado, conforme orientação vigente.
Publicação e teste em aparelho físico não executados.
