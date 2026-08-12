FROM node:20-alpine AS builder

WORKDIR /app

COPY ["Healthmate Ai/package.json", "Healthmate Ai/package-lock.json", "Healthmate Ai/prisma/schema.prisma", "./"]
COPY ["Healthmate Ai/", "Healthmate Ai/"]

WORKDIR /app/Healthmate Ai
RUN npm ci
RUN npx prisma generate

FROM node:20-alpine AS runner
WORKDIR /app/Healthmate Ai
COPY --from=builder /app/Healthmate Ai ./

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
