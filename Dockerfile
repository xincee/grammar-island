FROM node:24-bookworm-slim AS local
WORKDIR /srv
COPY operations.mjs snapshot.mjs arena.mjs schema-upgrade.mjs payments.mjs refunds.mjs portfolio.mjs crew.mjs schools.mjs server.mjs schema.sql seed.json backup.mjs ./
COPY assets ./assets
RUN mkdir /srv/data && chown node:node /srv/data
USER node
ENV HOST=0.0.0.0 PORT=4188
EXPOSE 4188
CMD ["node","server.mjs"]

FROM local AS service
USER root
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
USER node
