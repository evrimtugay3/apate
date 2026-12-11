FROM node:24-bookworm-slim

WORKDIR /app
RUN install -d -m 0700 -o node -g node /var/lib/apate
COPY --chown=node:node server.mjs seed.mjs ./
COPY --chown=node:node public/ ./public/

ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 APATE_DATA_DIR=/var/lib/apate
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
