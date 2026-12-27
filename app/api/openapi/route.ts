const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Ponte API",
    version: "1.0.0",
    description: "Documentação das APIs públicas do site Ponte.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Visitas" },
    { name: "Steam" },
    { name: "Spotify" },
  ],
  paths: {
    "/api/visits": {
      post: {
        tags: ["Visitas"],
        summary: "Registra uma visita ao site",
        responses: {
          "200": {
            description: "Visita registrada.",
            content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean", example: true } } } } },
          },
          "503": { description: "Falha ao registrar visita." },
        },
      },
      get: {
        tags: ["Visitas"],
        summary: "Consulta o resumo e as visitas recentes (admin)",
        security: [{ AdminPassword: [] }],
        responses: {
          "200": {
            description: "Resumo e até 200 visitas recentes.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    summary: { type: "object" },
                    visits: {
                      type: "array",
                      items: { type: "object" },
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Cabeçalho de administrador ausente ou inválido." },
          "503": { description: "Falha ao consultar visitas." },
        },
      },
    },
    "/api/steam/games": {
      get: {
        tags: ["Steam"],
        summary: "Busca uma página de jogos da Steam",
        parameters: [{ name: "offset", in: "query", required: false, description: "Índice inicial; padrão 12.", schema: { type: "integer", minimum: 0, default: 12 } }],
        responses: {
          "200": { description: "Página de jogos." },
          "400": { description: "Offset inválido." },
          "503": { description: "Chave da Steam não configurada." },
        },
      },
    },
    "/api/spotify/login": {
      get: {
        tags: ["Spotify"],
        summary: "Inicia a autorização do Spotify",
        responses: {
          "307": { description: "Redireciona para autorização ou retorna ao site se o Spotify não estiver configurado." },
        },
      },
    },
    "/api/spotify/callback": {
      get: {
        tags: ["Spotify"],
        summary: "Recebe o retorno da autorização do Spotify",
        parameters: [
          { name: "code", in: "query", required: false, schema: { type: "string" } },
          { name: "state", in: "query", required: false, schema: { type: "string" } },
          { name: "error", in: "query", required: false, schema: { type: "string" } },
        ],
        responses: { "307": { description: "Redireciona de volta ao site com o resultado da autorização." } },
      },
    },
    "/api/spotify/playlists": {
      get: {
        tags: ["Spotify"],
        summary: "Lista as playlists do Spotify configurado",
        responses: {
          "200": { description: "Playlists encontradas.", content: { "application/json": { schema: { type: "object", properties: { playlists: { type: "array", items: { type: "object" } } } } } } },
          "401": { description: "Conexão do Spotify necessária ou expirada." },
          "502": { description: "Token do Spotify indisponível." },
          "503": { description: "Spotify não configurado ou playlists indisponíveis." },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      AdminPassword: {
        type: "apiKey",
        in: "header",
        name: "x-admin-password",
        description: "Senha configurada em VISITOR_ADMIN_PASSWORD.",
      },
    },
  },
} as const;

export function GET() {
  return Response.json(openapi, {
    headers: { "Cache-Control": "no-store" },
  });
}
