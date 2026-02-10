# Cansolve Data Agent - Frontend (Next.js)
FROM node:20-alpine

WORKDIR /app

# Use npmmirror for China
RUN npm config set registry https://registry.npmmirror.com

COPY package*.json ./
RUN npm ci

COPY . .
EXPOSE 3000

CMD ["npm", "run", "dev"]
