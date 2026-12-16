# tiktok-discord-bot
This program will download a tiktok given the mobile version of the website and will reply to a discord message with the video file.

## Important environment setup
- Create a new .env file based off of template.env (or export `token` in bash/zsh)
- Insert the Discord API token into the .env file (variable name: `token`)
- In the Discord developer portal, enable the **Message Content** privileged intent for your bot (Bot > Privileged Gateway Intents). Without it the bot cannot read messages.
- Supported links: `https://vm.tiktok.com/<code>`, `https://vt.tiktok.com/<code>`, `https://www.tiktok.com/t/<code>` and `https://www.tiktok.com/@<user>/video/<id>`. Anything else is ignored.
- Optional: set `YTDLP_PATH` if `yt-dlp` is not on your PATH.
- Only messages containing a TikTok link or a `!tictaco` command are logged (user/channel ids only, never message content) to `log/output.log`. In Docker (`LOG_TO_STDOUT=1`) logs go to stdout; use `docker logs`. No log volume is mounted.

## Commands
- `!tictaco help`
- `!tictaco delete toggle`

## Run the application with node
Requires Node 18+ and [yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) (plus ffmpeg) on your PATH.
```
pip3 install -U yt-dlp   # or: brew install yt-dlp ffmpeg
npm ci
npm start
```

## Tests
```
npm test
```

## Run the application using docker
```
docker build . -t tiktok-downloader-discord-bot:latest
docker run --env-file .env tiktok-downloader-discord-bot
```
## Run with docker-compose
```
docker-compose up
```
Note: when using docker-compose it is important to set your discord bot token variable in your shell of choice and export that token.
```
export token=
```

Known limitation: Discord rejects uploads over its size limit (8MB by default, see issue #2); such videos are skipped and the bot replies that it couldn't fetch the video.

## yt-dlp pinning (Docker)
The Dockerfile pins yt-dlp via `ARG YTDLP_VERSION` and verifies the binary against the release's `SHA2-256SUMS`. This protects against a tampered download, but TikTok changes often, so a pinned yt-dlp can break until you bump it: `docker build --build-arg YTDLP_VERSION=<release> .`
