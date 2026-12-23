# PRD — Projeto 3: Independência da nuvem

## Fonte de verdade
- Planejamento: `.opencode/project3.md`.
- Escopo: executar a aplicação com todos os arquivos necessários no repositório.
- Não publicar credenciais, contas reais ou histórico pessoal no GitHub.
- Não usar OpenCode para executar este remix.
- Não ativar monitor.

## Estado confirmado
- A biblioteca e as regras de aprendizagem já estão em arquivos TypeScript.
- Autenticação atual importa o cliente da nuvem.
- Progresso e familiaridade atuais usam funções com acesso à nuvem.
- O painel utiliza o histórico de sessões e respostas.
- Existe um layout protegido que consulta o usuário antes de abrir o painel.
- O aplicativo usa TanStack Start e Router.
- Não há PRD nem roadmap do projeto 3 no inventário inicial.

## Decisão de arquitetura
- Criar serviço independente em `standalone/` executado por Bun.
- SQLite é persistido em disco privado no servidor, nunca no navegador.
- O mesmo serviço atende arquivos compilados e API privada.
- A compilação independente usa Vite, React e o roteador existente.
- A compilação do editor continua com TanStack Start.
- A API é chamada pelo navegador na mesma origem.
- O editor utiliza proxy local somente durante desenvolvimento.
- O serviço independente não é importado pelo runtime Worker.
- Não substituir a estrutura fixa do aplicativo.
- Não modificar arquivos gerados de integração.
- Remover dependências obrigatórias da nuvem do caminho ativo.
- Preservar o currículo fixo e todas as regras puras existentes.
- A hospedagem própria requer Bun e disco persistente.
- GitHub guarda código; não executa um servidor persistente por si só.

## Contas
- Contas próprias usam e-mail como identificador e senha forte.
- O serviço não envia e-mails nem declara um endereço como verificado.
- Os botões de entrada social dependentes da nuvem deixam o caminho ativo.
- Senhas são armazenadas como hash Argon2id.
- Tokens de sessão são aleatórios e armazenados como hash SHA-256.
- A sessão fica em cookie HttpOnly, limitado à origem e caminho raiz.
- Cookie Secure quando a conexão pública usa HTTPS.
- Sessões expiram após sete dias.
- Saída revoga a sessão e limpa o cookie.
- Chamadas privadas consultam sessão válida no servidor.
- Identidade de proprietário vem da sessão, nunca do corpo recebido.
- Contas da nuvem não são automaticamente convertidas em contas locais.

## Persistência
- Tabelas: usuários, sessões de acesso, estados, sessões de estudo, eventos e familiaridade.
- Chaves compostas incluem usuário e item para impedir sobreposição entre contas.
- SQL usa parâmetros, não concatenação de entradas.
- SQLite habilita foreign_keys, WAL e busy_timeout.
- Inicialização cria apenas o esquema próprio.
- Diretório privado tem permissão restrita.
- Arquivos privados não são incluídos nos arquivos estáticos servidos.
- O serviço recusa caminhos privados e desconhecidos de API.
- A escrita da sessão, eventos e revisões ocorre em uma transação.
- Falha de validação acontece antes de qualquer escrita.
- Reforços continuam separados de respostas iniciais.
- Familiaridade não cria eventos, sessões nem domínio comprovado.
- Desfazer remove somente a classificação do item da conta atual.
- A classificação aceita apenas IDs do currículo.
- Data de classificação não pode estar no futuro.

## Contrato da API
- Prefixo: `/api/local`.
- GET `/health`: estado público sem dados privados.
- GET `/auth/user`: usuário mínimo ou null.
- POST `/auth/signup`: cria conta própria.
- POST `/auth/signin`: valida senha e cria sessão.
- POST `/auth/signout`: revoga sessão atual.
- GET `/states`: revisões da conta atual.
- GET `/progress`: painel da conta atual.
- GET `/familiarity`: classificação da conta atual.
- POST `/familiarity`: salva ou desfaz classificação.
- POST `/study`: salva sessão e atualiza revisões.
- GET desconhecido de API retorna 404.
- Método não implementado não executa operação.
- Respostas privadas usam Cache-Control no-store.
- Respostas de erro não expõem SQL, hashes ou tokens.
- Corpo tem limite explícito.
- Escritas validam Origin contra a origem pública.
- API não habilita CORS amplo.

## Execução e entrega
- `bun install --frozen-lockfile` instala dependências versionadas.
- `bun run build:standalone` compila o aplicativo próprio.
- `bun run start:standalone` atende aplicativo e API.
- PORT configura a porta.
- HOST configura a interface de rede.
- VERDICT_DATA_DIR configura diretório privado.
- Diretório padrão próprio fica fora do repositório.
- Contêiner opcional monta volume persistente privado.
- Produção deve usar HTTPS com proxy reverso confiável.
- Dados não acompanham commits por padrão.
- Backup usa mecanismo SQLite consistente.
- Restaurar requer parar o serviço e substituir arquivo privado.
- Não copiar arquivos WAL isoladamente durante execução.
- Exportação da nuvem depende do proprietário e da ferramenta de exportação da plataforma.
- Não executar dump completo nem publicar registros pessoais.
- Não prometer recuperação de senhas ou envio de e-mails inexistentes.

## Critérios detalhados de aceite

### AC-001 — Instalação limpa
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: clonar o repositório e instalar com lockfile.
- Resultado exigido: as dependências são resolvidas sem credenciais da nuvem.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-002 — Compilação própria
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: executar build:standalone sem variáveis da nuvem.
- Resultado exigido: arquivos do aplicativo são produzidos.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-003 — Inicialização
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: iniciar o serviço com diretório vazio.
- Resultado exigido: esquema é criado e health responde.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-004 — Reinicialização
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: parar e iniciar com o mesmo diretório.
- Resultado exigido: contas e progresso continuam disponíveis.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-005 — Diretório privado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar caminho de dados.
- Resultado exigido: fica fora do repositório por padrão.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-006 — Permissões
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar permissões do diretório.
- Resultado exigido: somente o proprietário tem acesso.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-007 — Página inicial
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir a raiz no navegador.
- Resultado exigido: conteúdo e navegação existentes aparecem.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-008 — Biblioteca
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir biblioteca sem conta.
- Resultado exigido: currículo completo permanece acessível.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-009 — Método
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir método sem conta.
- Resultado exigido: conteúdo existente permanece acessível.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-010 — Painel anônimo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir painel sem cookie.
- Resultado exigido: entrada é exigida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-011 — Mapa visitante
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir mapa sem conta.
- Resultado exigido: experimentação não escreve no servidor.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-012 — Estudo visitante
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: estudar sem conta.
- Resultado exigido: sessão de demonstração não ganha histórico privado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-013 — Cadastro válido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar e-mail e senha forte.
- Resultado exigido: conta própria é criada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-014 — E-mail normalizado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: cadastrar e-mail com espaços e maiúsculas.
- Resultado exigido: identificador é normalizado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-015 — Cadastro duplicado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: repetir e-mail existente.
- Resultado exigido: nenhuma segunda conta é criada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-016 — Senha curta
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar senha abaixo do mínimo.
- Resultado exigido: pedido é rejeitado sem conta.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-017 — E-mail inválido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar identificador inválido.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-018 — Senha longa
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar senha acima do limite.
- Resultado exigido: pedido é rejeitado antes de hashing.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-019 — Hash de senha
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar registro de teste.
- Resultado exigido: senha não está em texto simples.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-020 — Entrada válida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: entrar com conta de teste.
- Resultado exigido: sessão é estabelecida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-021 — Senha incorreta
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: entrar com senha incorreta.
- Resultado exigido: sessão não é estabelecida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-022 — Conta inexistente
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: entrar com e-mail inexistente.
- Resultado exigido: erro não revela dados privados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-023 — Usuário mínimo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar auth/user autenticado.
- Resultado exigido: somente id e e-mail são retornados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-024 — Usuário visitante
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar auth/user sem cookie.
- Resultado exigido: retorna null sem dados privados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-025 — Cookie HttpOnly
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar Set-Cookie em teste.
- Resultado exigido: script do navegador não recebe token.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-026 — Cookie HTTPS
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: fazer pedido com origem HTTPS.
- Resultado exigido: cookie contém Secure.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-027 — Expiração
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: usar sessão expirada de teste.
- Resultado exigido: consulta privada é rejeitada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-028 — Token adulterado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar cookie inventado.
- Resultado exigido: consulta privada é rejeitada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-029 — Token armazenado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar sessão de teste.
- Resultado exigido: valor bruto não está no SQLite.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-030 — Saída
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: sair da conta.
- Resultado exigido: sessão é revogada no servidor.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-031 — Reuso após saída
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: repetir cookie revogado.
- Resultado exigido: pedido privado é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-032 — Limpeza do painel
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: sair e usar navegação anterior.
- Resultado exigido: dados protegidos não reaparecem.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-033 — Estados anônimos
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar states sem cookie.
- Resultado exigido: responde 401.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-034 — Progresso anônimo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar progress sem cookie.
- Resultado exigido: responde 401.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-035 — Mapa anônimo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar familiarity sem cookie.
- Resultado exigido: responde 401.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-036 — Escrita anônima
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar study sem cookie.
- Resultado exigido: nenhum registro é criado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-037 — Isolamento do mapa
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: classificar item na conta A e consultar B.
- Resultado exigido: conta B não recebe classificação de A.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-038 — Isolamento dos estados
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: estudar na conta A e consultar B.
- Resultado exigido: conta B não recebe revisões de A.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-039 — Isolamento do histórico
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar sessão na conta A e consultar B.
- Resultado exigido: conta B não recebe sessões nem eventos de A.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-040 — Proprietário forjado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar user_id de outra conta.
- Resultado exigido: identidade vem da sessão verificada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-041 — Classificação desconhecido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar unknown em item válido.
- Resultado exigido: classificação correta é persistida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-042 — Classificação familiar
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar familiar em item válido.
- Resultado exigido: classificação correta é persistida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-043 — Classificação conhecido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar known em item válido.
- Resultado exigido: classificação correta é persistida.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-044 — Reclassificação
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: alterar classificação existente.
- Resultado exigido: existe um único registro atualizado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-045 — Desfazer
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar familiaridade null.
- Resultado exigido: registro atual é removido.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-046 — Desfazer isolado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: desfazer em B item classificado por A.
- Resultado exigido: registro de A permanece.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-047 — Item inválido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar item inexistente do currículo.
- Resultado exigido: nenhum registro é salvo.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-048 — Valor inválido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar classificação inexistente.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-049 — Data futura
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar classifiedAt no futuro.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-050 — Data original
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar classifiedAt válida ao desfazer e restaurar.
- Resultado exigido: data original é preservada.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-051 — Mapa sem métricas
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: classificar sem estudar e consultar progress.
- Resultado exigido: sessões e eventos continuam vazios.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-052 — Sessão válida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar resposta de item válido.
- Resultado exigido: sessão, evento e revisão são gravados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-053 — Resposta inicial
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar resposta não reforço.
- Resultado exigido: planned_count considera a resposta.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-054 — Reforço
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: salvar resposta de reforço.
- Resultado exigido: reinforcement_count fica separado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-055 — Precisão
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: combinar resposta inicial e reforço.
- Resultado exigido: initial_correct não inclui reforço.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-056 — Revisão sequencial
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: responder duas vezes ao mesmo item.
- Resultado exigido: cálculo usa o estado anterior na ordem das respostas.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-057 — Sessão vazia
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar answers vazio.
- Resultado exigido: nenhuma escrita é feita.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-058 — Sessão grande
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar mais de cem respostas.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-059 — Grade inválida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar grade fora do contrato.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-060 — Modo inválido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar modo inexistente.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-061 — Duração inválida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar duração negativa.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-062 — Atomicidade
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: induzir falha em parte da transação.
- Resultado exigido: nenhuma sessão parcial permanece.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-063 — Painel real
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar progress após sessão.
- Resultado exigido: contagens correspondem aos registros salvos.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-064 — Revisões após recarga
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: recarregar após estudo.
- Resultado exigido: estados permanecem no servidor.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-065 — Mapa após recarga
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: recarregar após classificação.
- Resultado exigido: classificação permanece no servidor.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-066 — Mapa retomado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir mapa com itens classificados.
- Resultado exigido: fila respeita classificações existentes.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-067 — CSRF externo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar POST com Origin externo.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-068 — CSRF sem origem
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar POST sem Origin.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-069 — Origem válida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar POST da origem pública.
- Resultado exigido: pedido validado pode executar.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-070 — Corpo inválido
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar JSON malformado.
- Resultado exigido: erro controlado sem escrita.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-071 — Corpo excessivo
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: enviar corpo acima do limite.
- Resultado exigido: pedido é rejeitado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-072 — Cache privado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar resposta de progress.
- Resultado exigido: Cache-Control é no-store.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-073 — API inexistente
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: consultar endpoint desconhecido.
- Resultado exigido: retorna erro JSON 404.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-074 — Arquivo privado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: tentar abrir arquivo SQLite por URL.
- Resultado exigido: arquivo não é servido.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-075 — Travessia de caminho
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: tentar escapar da pasta estática.
- Resultado exigido: arquivo externo não é servido.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-076 — Página profunda
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: recarregar /mapa no serviço próprio.
- Resultado exigido: aplicativo abre a rota correta.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-077 — Recursos estáticos
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: pedir script compilado.
- Resultado exigido: tipo de conteúdo permite carregamento.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-078 — Fonte independente
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: bloquear rede externa e abrir aplicativo.
- Resultado exigido: fontes locais ou alternativas continuam legíveis.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-079 — Sem API da nuvem
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: bloquear domínio da nuvem durante uso.
- Resultado exigido: cadastro, mapa e estudo próprios continuam funcionando.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-080 — Sem OAuth obrigatório
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir entrada própria.
- Resultado exigido: não oferece botões que dependam do broker antigo.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-081 — Backup consistente
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: executar comando de backup em conta de teste.
- Resultado exigido: snapshot SQLite íntegro é gerado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-082 — Backup privado
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar destino de backup.
- Resultado exigido: não está nos arquivos estáticos nem versionado.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-083 — Restauração
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: restaurar snapshot com serviço parado.
- Resultado exigido: registros de teste reaparecem.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-084 — Contêiner
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: revisar receita de contêiner.
- Resultado exigido: volume de dados persiste fora da camada de imagem.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-085 — Documentação
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: seguir comandos documentados.
- Resultado exigido: nenhum segredo fictício é necessário.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-086 — Histórico anterior
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: ler limites de migração.
- Resultado exigido: não se afirma que contas antigas foram transferidas.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-087 — Senha esquecida
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: ler limites de operação.
- Resultado exigido: não se promete recuperação automática inexistente.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-088 — Tipos
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: executar verificação de tipos.
- Resultado exigido: nenhum erro de contrato permanece.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-089 — Testes existentes
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: executar testes de aprendizagem.
- Resultado exigido: regras anteriores continuam válidas.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-090 — Segurança independente
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: revisar diferença de implementação.
- Resultado exigido: achados altos são corrigidos ou explicitados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-091 — Desktop
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir páginas em 1280px.
- Resultado exigido: fluxos essenciais são exercitados.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-092 — Telefone
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir páginas em 390px.
- Resultado exigido: controles essenciais permanecem utilizáveis.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-093 — Sem dados fictícios
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: abrir painel de conta nova.
- Resultado exigido: não aparecem sessões inventadas.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-094 — Sem dados no Git
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: inspecionar status e arquivos preparados.
- Resultado exigido: SQLite, cookies e credenciais não entram no commit.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-095 — Gates exatos
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: atualizar roadmap após verificações.
- Resultado exigido: somente etapas verificadas recebem conclusão.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-096 — Publicação própria
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: ler guia de hospedagem.
- Resultado exigido: disco persistente e HTTPS são exigidos.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-097 — Limite do editor
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: ler guia do editor.
- Resultado exigido: proxy local não é confundido com hospedagem permanente.
- Evidência: registrar resultado real no gate da fase correspondente.

### AC-098 — Conclusão
- Preparação: ambiente de teste independente, sem dados reais.
- Ação: revisar pendências externas.
- Resultado exigido: cada limite tem responsável ou condição explícita.
- Evidência: registrar resultado real no gate da fase correspondente.

## Fases e dependências
- Fase 1 fixa contratos antes de qualquer troca de dados.
- Fase 2 entrega serviço e testes sem depender da interface.
- Fase 3 integra a interface com contratos da fase 2.
- Fase 4 verifica tipos, testes, navegador e pacote limpo.
- Não concluir migração histórica sem exportação autorizada.
- Não iniciar novo projeto automaticamente antes de registrar limites atuais.

## Ideias opcionais fora do escopo
- Recuperação de senha via SMTP próprio.
- Provedores sociais configurados pelo proprietário.
- Migração assistida de exportação histórica fornecida pelo proprietário.
- Escala horizontal com PostgreSQL próprio.
- Backup automático externo com destino explicitamente autorizado.
