FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install
RUN npx prisma generate --generator client

COPY . .

RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    MESSAGE_KEY_V1="build-time-placeholder" \
    UPLOAD_DIR="/tmp/uploads" \
    npm run build

EXPOSE 3000

ENV HOST=0.0.0.0
ENV PORT=3000

CMD ["sh", "-c", "npx prisma migrate deploy && node build"]