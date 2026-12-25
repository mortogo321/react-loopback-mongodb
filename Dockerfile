FROM oven/bun:1.5.0-alpine AS web
WORKDIR /app/web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile --no-cache
COPY web .
RUN bun run build

FROM oven/bun:1.5.0-alpine AS server
WORKDIR /app/server
COPY server/package.json server/bun.lock ./
RUN bun install --frozen-lockfile --no-cache
COPY server .
RUN bun run build

FROM oven/bun:1.5.0-alpine AS dependencies
WORKDIR /app/server
COPY server/package.json server/bun.lock ./
RUN bun install --frozen-lockfile --no-cache --production

FROM node:26.15.1-alpine
WORKDIR /app/server
ENV NODE_ENV=production HOST=0.0.0.0
COPY --from=dependencies /app/server/node_modules node_modules
COPY --from=server /app/server/dist dist
COPY --from=web /app/web/dist ../web/dist
USER node
EXPOSE 8080
# Not with --spider, because that sends a HEAD request, and LoopBack only answers GET
HEALTHCHECK --start-period=30s --start-interval=1s CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/health"]
# Without the option, Node warns about a storage for browsers that nothing here uses
CMD ["node", "--no-experimental-webstorage", "--enable-source-maps", "dist/src/main.js"]
