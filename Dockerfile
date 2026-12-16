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

EXPOSE 5173

CMD ["sh", "-c", "npx prisma migrate deploy && node build"]