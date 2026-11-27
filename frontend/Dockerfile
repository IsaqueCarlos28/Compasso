# syntax=docker/dockerfile:1

##########
# Build  #
##########
FROM node:22.23.5-alpine AS build
WORKDIR /app

# Install dependencies from lockfile for reproducible builds.
COPY package.json package-lock.json ./
RUN npm ci

# Copy only files required by the production build.
COPY tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts vite-env.d.ts playwright.config.ts index.html ./
COPY src ./src
COPY tests ./tests

# VITE_* variables are baked into the bundle at build time. Do not pass secrets.
RUN npm run build

###########
# Runtime #
###########
FROM nginx/nginx-unprivileged:1.30.8-alpine AS runtime

# Static SPA served by nginx unprivileged (non-root, listens on 8080).
USER root
RUN rm -rf /usr/share/nginx/html/* && apk upgrade --no-cache libxml2 libexpat zlib
COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=nginx:nginx /app/dist /usr/share/nginx/html
USER 101

EXPOSE 8080

# busybox wget is available in the alpine image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
