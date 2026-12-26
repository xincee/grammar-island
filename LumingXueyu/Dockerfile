FROM node:24-bookworm-slim AS local
WORKDIR /srv
COPY operations.mjs insights.mjs faculty.mjs assignments.mjs work-feedback.mjs database-write.mjs snapshot.mjs arena.mjs community.mjs teaching.mjs quiet-time.mjs schema-upgrade.mjs payments.mjs billing.mjs refunds.mjs portfolio.mjs crew.mjs schools.mjs server.mjs schema.sql seed.json backup.mjs ./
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
