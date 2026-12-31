# Ponte — minha vitrine

Site pessoal construído com Next.js para reunir filmes, música, livros, jogos, fotos e outras experiências interativas. O conteúdo é integrado a serviços externos e algumas ferramentas administrativas usam banco PostgreSQL.

## Conteúdo e funcionalidades

- **Início (`/`)** — navegação pelas seções, relógio local, tela de carregamento com visual do Windows XP, vitrine 3D interativa do Kirby, player de música, registro de visitas e links para redes sociais.
- **Letterboxd (`/letterboxd`)** — atividade recente do perfil configurado, com filmes, pôsteres, avaliações, datas e links para os reviews. Os dados vêm do feed RSS público.
- **Criador de stories (`/letterboxd/criar`)** — alterna entre reviews do Letterboxd e busca de filmes e séries no TMDB; permite escolher pôsteres, logos de título e fundos do TMDB ou enviar uma imagem, ajustar a composição e exportar a arte em PNG vertical 1080 × 1920. No modo Letterboxd, permite ativar o texto do log abaixo da avaliação e escolher sua fonte; na busca do TMDB, a avaliação é composta manualmente por corações.
- **Playlists (`/spotify`)** — exibe playlists em destaque e, quando a conta do proprietário está conectada, permite navegar pelas playlists atuais e reproduzir a selecionada pelo player incorporado do Spotify.
- **Livros** — mostra as estantes “já li”, “quero ler” e “parei de ler”, carregadas do Open Library.
- **Jogos (`/jogos`)** — biblioteca Steam ordenada por tempo de jogo, com horas totais e recentes, conquistas e carregamento progressivo.
- **Gatos** — galeria de fotos local com interação visual ao mover o ponteiro.
- **Player global** — trilha de Sonic R hospedada em `public/audio/sonic-r`, com reprodução, pausa, faixas anterior/próxima, busca na faixa, volume, aleatório, repetição, fila e modo minimizado.
- **Visitas (`/admin/visitas`)** — painel protegido por senha com totais e até 200 registros recentes. A visita é contada no máximo uma vez por navegador ao dia usando um identificador aleatório em cookie; IP e nome não são armazenados.
- **Documentação da API (`/docs`)** — interface Swagger servida pelo endpoint `/api/openapi`.

O Kirby 3D acompanha o ponteiro, anima ao ser clicado e alterna falas e áudios locais. O player global fica disponível nas páginas do site e inicia somente após interação do usuário.

## Rotas

| Caminho | Descrição |
| --- | --- |
| `/` | Página principal e seções da vitrine |
| `/letterboxd` | Seção de filmes em página própria |
| `/letterboxd/criar` | Editor de stories |
| `/spotify` | Seção de playlists em página própria |
| `/jogos` | Biblioteca Steam em página própria |
| `/admin/visitas` | Painel administrativo de visitas |
| `/docs` | Interface Swagger da API |

## APIs do projeto

| Endpoint | Método | Função |
| --- | --- | --- |
| `/api/letterboxd/entries?username=...` | GET | Consulta o feed RSS público de um perfil Letterboxd válido |
| `/api/letterboxd/poster?url=...` | GET | Busca pôsteres do Letterboxd por um proxy restrito a hosts permitidos |
| `/api/tmdb/images?query=...` | GET | Pesquisa até cinco filmes e séries correspondentes e devolve pôsteres, logos de título e fundos retornados pelo TMDB |
| `/api/tmdb/image?path=...` | GET | Busca imagens do TMDB por um proxy com tamanhos e caminhos permitidos |
| `/api/google-fonts` | GET | Lista fontes do Google Fonts; exige `GOOGLE_FONTS_API_KEY` no servidor |
| `/api/steam/games?offset=...` | GET | Entrega uma página da biblioteca Steam |
| `/api/spotify/login` | GET | Inicia a autorização OAuth do Spotify |
| `/api/spotify/callback` | GET | Valida o retorno OAuth e salva o token de atualização |
| `/api/spotify/playlists` | GET | Busca playlists da conta Spotify configurada |
| `/api/visits` | POST | Registra uma visita |
| `/api/visits` | GET | Consulta visitas; exige o cabeçalho `x-admin-password` |
| `/api/openapi` | GET | Documento OpenAPI usado pela página `/docs` |

## Tecnologias e serviços

- Next.js 16 com App Router, React 19 e TypeScript.
- CSS global e Tailwind CSS 4.
- Three.js, React Three Fiber e Drei para a experiência 3D.
- Open Library, Letterboxd RSS, Steam Web API, Spotify Web API e TMDB.
- Neon PostgreSQL Serverless para visitas e persistência do token de atualização do Spotify.
- Vercel Analytics.

## Configuração local

Requer Node.js e npm. Copie `.env.example` para `.env.local` e preencha as variáveis necessárias para os recursos que deseja habilitar:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Abra `http://localhost:3000`. Os recursos com configuração ausente exibem uma mensagem ou deixam de carregar; a página e os recursos que não dependem dessas credenciais continuam disponíveis.

### Variáveis de ambiente

| Variável | Usada para |
| --- | --- |
| `STEAM_WEB_API_KEY` | Acesso à Steam Web API para biblioteca e conquistas |
| `DATABASE_URL` | Conexão com o PostgreSQL/Neon para visitas e token do Spotify |
| `VISITOR_ADMIN_PASSWORD` | Senha do painel `/admin/visitas` |
| `SPOTIFY_CLIENT_ID` | Aplicativo OAuth do Spotify |
| `SPOTIFY_CLIENT_SECRET` | Segredo do aplicativo OAuth do Spotify |
| `SPOTIFY_REDIRECT_URI` | URL de callback cadastrada no aplicativo Spotify; no exemplo, `http://127.0.0.1:3000/api/spotify/callback` |
| `SPOTIFY_OWNER_ID` | ID da conta Spotify que pode conectar e fornecer as playlists |
| `TMDB_API_READ_ACCESS_TOKEN` | Token de leitura usado pelo servidor para buscar imagens no TMDB |
| `GOOGLE_FONTS_API_KEY` | Chave usada no servidor para listar fontes do Google Fonts no editor |

`STEAM_WEB_API_KEY` habilita a biblioteca da Steam. Para playlists dinâmicas, configure as quatro variáveis `SPOTIFY_*`, registre a mesma URL de callback no painel de desenvolvedor do Spotify e conecte a conta proprietária em `/spotify`. Sem a conexão, as playlists em destaque continuam sendo exibidas. O token do TMDB é opcional para o restante do site, mas necessário para buscar imagens no editor de stories. `GOOGLE_FONTS_API_KEY` é opcional e habilita a listagem de fontes; a chave fica apenas no servidor.

Visitas e conexão persistente do Spotify dependem de `DATABASE_URL`. O painel de visitas requer `VISITOR_ADMIN_PASSWORD`. Mantenha os segredos em `.env.local` ou nas variáveis do ambiente de deploy e não os publique no repositório.

## Comandos

```bash
npm run dev    # servidor de desenvolvimento
npm run lint   # ESLint
npm run build  # build de produção
npm run start  # inicia o build de produção
```

## Deploy

O projeto pode ser publicado na Vercel. Cadastre nas configurações do projeto as variáveis necessárias listadas acima — especialmente `DATABASE_URL` para as funcionalidades persistidas e `GOOGLE_FONTS_API_KEY` para a lista de fontes — e faça um novo deploy após alterá-las. Cadastre também a URL de produção de `/api/spotify/callback` no aplicativo do Spotify.

## Estrutura principal

- `app/` — páginas, layouts, componentes, rotas de API e utilitários.
- `app/components/` — seções da vitrine, player, editor e controles compartilhados.
- `app/lib/` — integração Steam, configuração e tokens Spotify, acesso ao banco e limpeza dos dados do Letterboxd.
- `public/` — imagens, áudio, modelo 3D e outros recursos estáticos.
- `.env.example` — nomes das variáveis de ambiente esperadas, sem credenciais.
