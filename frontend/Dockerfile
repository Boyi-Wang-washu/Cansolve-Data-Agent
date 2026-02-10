# Cansolve Data Agent - Frontend (Next.js Production)
FROM node:20-alpine AS builder

WORKDIR /app

# Use npmmirror for China
RUN npm config set registry https://registry.npmmirror.com

COPY package*.json ./
RUN npm ci

COPY . .

# Production: API calls go through Nginx reverse proxy (relative paths)
ENV NEXT_PUBLIC_API_URL=""

RUN npm run build

# --- Production stage ---
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/src/app/favicon.ico ./public/favicon.ico

EXPOSE 3000

CMD ["node", "server.js"]
