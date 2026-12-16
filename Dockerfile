FROM node:20-slim

WORKDIR /home/app

# yt-dlp (standalone binary) + ffmpeg for muxing
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl ffmpeg python3 \
    && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
    && chmod a+rx /usr/local/bin/yt-dlp \
    && apt-get purge -y curl && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Bundle app source
COPY . .

USER node
RUN mkdir -p /home/app/log && chown node:node /home/app/log
CMD [ "node", "src/discord_client/client.js" ]
