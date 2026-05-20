# syntax=docker/dockerfile:1

# =============================================================================
# Stage 1 — Build
# =============================================================================
FROM node:24-alpine AS build

WORKDIR /app

# Install bun for faster dependency resolution
RUN corepack enable && corepack prepare bun@latest --activate

# Install dependencies first (layer caching)
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# Copy source and build
COPY . .
RUN bun run build --configuration production

# =============================================================================
# Stage 2 — Production
# =============================================================================
FROM node:24-alpine AS production

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy built artifacts from build stage
COPY --from=build /app/dist ./dist

# Install only production dependencies for the server runtime
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

# Switch to non-root user
USER nodejs

# Expose SSR server port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/', (r) => { process.exit(r.statusCode === 200 ? 0 : 1) })"

# Start the SSR server
CMD ["node", "dist/Movies-App/server/server.mjs"]
