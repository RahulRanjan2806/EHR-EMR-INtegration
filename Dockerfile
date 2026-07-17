# syntax=docker/dockerfile:1

# ---- Base ----
FROM node:20-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# ---- Dependencies (cached layer) ----
FROM base AS deps
COPY package.json package-lock.json* ./
# Install only production deps for a lean runtime image.
RUN npm ci --omit=dev

# ---- Runtime ----
FROM base AS runtime
# Run as the built-in non-root `node` user for safety.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

USER node

EXPOSE 3000

# Basic container healthcheck hitting the /health endpoint.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
