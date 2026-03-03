FROM node:22-alpine

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* /app/
RUN pnpm install || true

COPY . /app

EXPOSE 5173
