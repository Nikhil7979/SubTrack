# SubTrack: one image with the API and the built React client.
# Stage 1: build the client
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: the API, which also serves the built client from /app/public
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package*.json ./
RUN npm install --omit=dev
COPY server/ ./
COPY --from=client /client/dist ./public
EXPOSE 5001
CMD ["node", "src/server.js"]
