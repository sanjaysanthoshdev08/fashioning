# Build stage: Angular production build (browser bundle + SSR server).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build

# Run stage: Node SSR server with production dependencies only, non-root user.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
# BACKEND_URL tells the SSR server where to forward /api calls.
CMD ["node", "dist/frontend/server/server.mjs"]
