FROM node:22.21.1-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY index.html style.css leaf.webp astro.js suriya.js data.js app.js chat.js server.js ./
COPY fonts ./fonts
USER node
EXPOSE 8080
CMD ["node", "server.js"]
