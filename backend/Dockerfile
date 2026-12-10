# EventHub API (Express + Prisma)
FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npx tsc -p tsconfig.build.json

FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production
# Full node_modules are kept so `npm run seed` (tsx) and `prisma migrate deploy` work inside the container.
COPY --from=build /app /app
EXPOSE 4000
# Apply pending migrations, then start the server.
CMD ["npm", "run", "start:prod"]
