const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { parseTikTokUrl } = require("./urlValidator");

const DOWNLOAD_TIMEOUT_MS = 60 * 1000;

module.exports = class TikTokDownloadService {
  constructor() {
    this.ytdlp = process.env.YTDLP_PATH || "yt-dlp";
    this.dir = fs.mkdtempSync(path.join(os.tmpdir(), "tiktok-bot-"));
  }

  async downloadVideo(url) {
    const safeUrl = parseTikTokUrl(url);
    if (!safeUrl) throw new Error("Rejected invalid TikTok URL");
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return this.useYtDlp(safeUrl, id);
  }

  // Runs yt-dlp with an argument array (no shell). Rejects on non-zero exit.
  useYtDlp(url, id) {
    return new Promise((resolve, reject) => {
      const output = path.join(this.dir, `${id}.mp4`);
      const args = [
        "--no-playlist",
        "--no-progress",
        "-f", "mp4/best",
        "--max-filesize", "8M",
        "-o", output,
        "--",
        url,
      ];
      const child = spawn(this.ytdlp, args, { stdio: ["ignore", "ignore", "pipe"] });
      let stderr = "";
      child.stderr.on("data", (d) => {
        if (stderr.length < 2000) stderr += d;
      });
      const timer = setTimeout(() => child.kill("SIGKILL"), DOWNLOAD_TIMEOUT_MS);
      child.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on("close", (code, signal) => {
        clearTimeout(timer);
        if (code === 0 && fs.existsSync(output)) {
          resolve(output);
        } else {
          reject(
            new Error(
              `yt-dlp failed (code=${code}, signal=${signal}): ${stderr.trim().slice(-300)}`
            )
          );
        }
      });
    });
  }
};
