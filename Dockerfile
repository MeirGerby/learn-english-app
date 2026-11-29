# The BFF as a container, for any host that runs Docker images.
# Build from the repo root:  docker build -t learn-english-bff .

FROM node:24-slim AS build
WORKDIR /app
ENV CI=true NX_DAEMON=false COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm exec nx build @learn-english/english-bff

# Vite bundles everything into dist/ except argon2, which is a native module,
# so it is the only package installed here. Keep its version the same as in
# pnpm-lock.yaml.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080

# Settings that are safe to publish. A variable set on the host replaces the
# value here, but one set to an empty value stops the server at startup.
ENV JWT_EXPIRES_IN=30d \
  CORS_ORIGIN=https://meirgerby.github.io \
  FRONTEND_URL=https://meirgerby.github.io/learn-english-app \
  RESEND_FROM_EMAIL=onboarding@resend.dev

# Never write secrets here: the repository is public, and an image keeps every
# ENV value. Set these on the host (Cloud Run: Variables & Secrets).
#   DATABASE_URL     required
#   JWT_SECRET       required
#   ADMIN_EMAILS     comma-separated; an email gets admin rights when it registers
#   RESEND_API_KEY   needed to send password-reset email

RUN echo '{"type":"module","private":true}' > package.json \
  && npm install --omit=dev --no-audit --no-fund argon2@0.45.2
COPY --from=build /app/apps/english/bff/dist ./
USER node
EXPOSE 8080
CMD ["node", "main.js"]
