# Production image for the Loudd web app (Next.js standalone output).
#
#   docker build -t loudd .
#   docker run --env-file .env.local -p 3000:3000 loudd
#
# The bible/ folder is baked in; mount your own over /app/bible to change the
# channel without rebuilding. Run migrations separately (pnpm db:migrate).

FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
RUN pnpm build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S loudd && adduser -S loudd -G loudd
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/bible ./bible
RUN mkdir -p generated && chown -R loudd:loudd /app
USER loudd
EXPOSE 3000
CMD ["node", "server.js"]
