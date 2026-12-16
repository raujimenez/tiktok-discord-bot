FROM node:20-slim

# Pinned yt-dlp release; bump this ARG to upgrade. The binary is verified
# against the SHA2-256SUMS file published with that release.
ARG YTDLP_VERSION=2026.12.12

WORKDIR /home/app

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl ffmpeg python3 \
    && cd /tmp \
    && curl -fsSLO "https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/yt-dlp" \
    && curl -fsSLO "https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/SHA2-256SUMS" \
    && grep -E ' yt-dlp$' SHA2-256SUMS | sha256sum -c - \
    && install -m 0755 yt-dlp /usr/local/bin/yt-dlp \
    && rm -f yt-dlp SHA2-256SUMS \
    && apt-get purge -y curl && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Bundle app source
COPY . .
RUN mkdir -p /home/app/log && chown -R node:node /home/app

# In Docker, log to stdout (see `docker logs`) instead of a file.
ENV LOG_TO_STDOUT=1

USER node
CMD [ "node", "src/discord_client/client.js" ]
