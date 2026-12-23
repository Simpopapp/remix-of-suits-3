# Verdict English — execução independente

Biblioteca de 300 itens de inglês jurídico e corporativo, sessões com revisão espaçada e mapa pessoal de conhecimento. O currículo está em `src/data/`; as regras de aprendizagem são funções testáveis em `src/lib/`.

## Executar fora do Lovable

Requisito: Bun 1.3 ou superior, em um computador/servidor com disco persistente. Não é necessário conta, chave ou serviço da nuvem anterior.

```sh
bun install --frozen-lockfile
bun run build:standalone
bun run start:standalone
```

Abra **http://localhost:4310**. O mesmo processo atende páginas e API. Crie uma conta própria na página **Entrar → Criar agora**. Não há dados fictícios no painel.

Os arquivos estáticos são gerados em `dist/standalone/`. O serviço próprio fica em `standalone/`. A compilação usa o roteador já existente; não precisa do runtime ou do monitor OpenCode.

## Dados privados e GitHub

Código, currículo, testes, lockfile e configuração de execução ficam no repositório. Contas, hashes, sessões, classificações e histórico são gravados em **`~/.verdict-english/verdict.sqlite`**, fora do repositório por padrão. Nunca coloque esse diretório, backups, cookies ou `.env` no GitHub.

GitHub sozinho não hospeda um processo com disco persistente. GitHub Pages sozinho não é suficiente para contas e progresso; use um servidor próprio ou o contêiner abaixo.

Configuração opcional, sem segredos obrigatórios:

| Variável           | Padrão               | Uso                                                  |
| ------------------ | -------------------- | ---------------------------------------------------- |
| `HOST`             | `127.0.0.1`          | Interface em que o serviço escuta                    |
| `PORT`             | `4310`               | Porta do aplicativo e API                            |
| `VERDICT_DATA_DIR` | `~/.verdict-english` | Diretório privado e persistente, fora do repositório |

Para acesso público, coloque um proxy reverso HTTPS na frente do serviço. Ele deve preservar `Host` e substituir `X-Forwarded-Proto` pelo protocolo verdadeiro, removendo valores enviados pelo visitante. Não exponha o serviço HTTP diretamente na internet. A porta local padrão só é acessível no próprio computador.

Senhas têm no mínimo 10 caracteres e são armazenadas como hashes Argon2id. Sessões usam cookies HttpOnly e expiram em sete dias; cada consulta privada valida o proprietário. Escritas verificam a origem. O e-mail é apenas um identificador: **não há confirmação por e-mail, recuperação de senha ou login social configurados** nesta instalação própria.

## Contêiner opcional

```sh
docker compose up --build -d
```

Abra http://localhost:4310. O volume `verdict-data` mantém dados entre reinicializações. Não use `docker compose down -v` para uma instalação com dados que deseja conservar. A receita não foi executada no ambiente Lovable; valide-a no seu Docker antes de utilizar em produção.

## Backup e restauração

```sh
bun run backup:standalone
```

O comando cria um snapshot SQLite consistente em `~/.verdict-english/backups/`, ou no diretório configurado. Pode ser executado com o serviço ativo; não copie apenas o arquivo principal enquanto WAL está em uso. Mantenha o backup privado, fora do repositório.

Para restaurar: pare o serviço; preserve uma cópia do diretório atual; substitua `verdict.sqlite` pelo snapshot; remova os arquivos `verdict.sqlite-wal` e `verdict.sqlite-shm` antigos **somente com o serviço parado**; confirme permissões privadas e reinicie. No contêiner, faça o mesmo no volume persistente, não na camada da imagem.

## Dados da instalação anterior

Esta entrega não exporta contas ou registros privados da nuvem. Contas locais são novas e senhas antigas não são transferidas. Para obter os dados anteriores, use **More → Database → Manage → Settings → Export data** no Lovable. Não publique essa exportação no GitHub. A importação desse histórico não está implementada e exige um pedido separado com a exportação autorizada e uma estratégia de associação de contas.

## Desenvolvimento e testes

```sh
bun run test
bun run build:standalone
bun run check:standalone
```

A checagem operacional faz dez tentativas, a cada 30 segundos, dentro de uma janela de cinco minutos e termina sozinha. Ela verifica disponibilidade, não substitui os testes de aprendizagem ou de navegador.

O serviço usa testes reais com SQLite temporário: isolamento entre contas, validação, sessão, transação atômica, separação de reforço e persistência após reabertura. Os testes do aplicativo preservam as regras anteriores.

Para trabalhar no editor ou no TanStack Start local, inicie o serviço próprio em outro terminal:

```sh
bun run start:standalone
bun run dev
```

O Vite e o encaminhamento de requisições do editor levam `/api/local` ao serviço na porta 4310, validando a origem. Para conectar o ambiente TanStack Start a um serviço próprio já hospedado, configure `VERDICT_API_URL` no servidor; nunca use essa variável para um destino que não controla. `bun run build` e `build:dev` são os comandos do ambiente TanStack Start/editor; **não substituem `build:standalone`**. A publicação padrão do Lovable não executa o processo Bun/SQLite. A prévia local comprova a integração, mas não é a hospedagem permanente deste serviço.

Arquivos gerados antigos de integração ficam preservados para compatibilidade com o editor e não são importados pelo aplicativo ativo. Nenhuma configuração da nuvem é necessária para a compilação ou execução independente. Fontes são empacotadas localmente; pronúncia depende das vozes que o navegador/sistema disponibiliza.
