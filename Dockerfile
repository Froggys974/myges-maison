# syntax=docker/dockerfile:1
FROM node:24-alpine

ENV NODE_ENV=production \
    TZ=Europe/Paris \
    PORT=8080

RUN apk add --no-cache tzdata

WORKDIR /app
# Aucune dépendance npm : on copie uniquement le code, en lecture seule pour l'utilisateur d'exécution.
COPY --chown=root:root package.json ./
COPY --chown=root:root src ./src
COPY --chown=root:root public ./public

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1

CMD ["node", "src/main.ts"]
