FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY photobooth/package*.json ./photobooth/
RUN npm --prefix photobooth ci
COPY . .
RUN npm --prefix photobooth run build && npm run build
EXPOSE 8080
CMD ["node", "server.mjs"]
