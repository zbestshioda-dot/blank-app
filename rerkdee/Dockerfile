FROM node:22.21.1-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY index.html ask.html style.css leaf.webp share.jpg astro.js suriya.js data.js reading.js shop.js app.js chat.js server.js ./
COPY fonts ./fonts
USER node
EXPOSE 8080
CMD ["node", "server.js"]
