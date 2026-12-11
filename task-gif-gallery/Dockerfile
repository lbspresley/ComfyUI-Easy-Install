# deps
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# build
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
# Bundle retention job (includes local lib/*) for the runner image
RUN npx --yes esbuild@0.25.0 scripts/retention.ts \
  --bundle \
  --platform=node \
  --format=cjs \
  --outfile=scripts/retention.js

# run
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATA_ROOT=/data/gifs
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs \
  && mkdir -p /data/gifs /app/scripts \
  && chown -R nextjs:nodejs /data/gifs /app

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/scripts/retention.js ./scripts/retention.js

USER nextjs
EXPOSE 3000
VOLUME ["/data/gifs"]
CMD ["node", "server.js"]
