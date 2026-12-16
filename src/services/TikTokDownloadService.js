const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { parseTikTokUrl } = require("./urlValidator");

const DOWNLOAD_TIMEOUT_MS = 60 * 1000;
const MAX_CONCURRENT = 2;

module.exports = class TikTokDownloadService {
  constructor() {
    this.ytdlp = process.env.YTDLP_PATH || "yt-dlp";
    this.dir = fs.mkdtempSync(path.join(os.tmpdir(), "tiktok-bot-"));
    this.active = 0;
    this.waiting = [];
  }

  async acquire() {
    if (this.active < MAX_CONCURRENT) {
      this.active++;
      return;
    }
    await new Promise((resolve) => this.waiting.push(resolve));
  }

  release() {
    const next = this.waiting.shift();
    if (next) next(); // hand the slot straight to the next waiter
    else this.active--;
  }

  // Remove the output file and any leftovers (.part, .ytdl, ...) for this id.
  cleanup(id) {
    try {
      for (const f of fs.readdirSync(this.dir)) {
        if (f.startsWith(id)) fs.rmSync(path.join(this.dir, f), { force: true });
      }
    } catch (e) {
      // best effort
    }
  }

  async downloadVideo(url) {
    const safeUrl = parseTikTokUrl(url);
    if (!safeUrl) throw new Error("Rejected invalid TikTok URL");
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await this.acquire();
    try {
      return await this.useYtDlp(safeUrl, id);
    } catch (err) {
      this.cleanup(id);
      throw err;
    } finally {
      this.release();
    }
  }

  // Runs yt-dlp with an argument array (no shell). Rejects on non-zero exit.
  useYtDlp(url, id) {
    return new Promise((resolve, reject) => {
      const output = path.join(this.dir, `${id}.mp4`);
      const args = [
        "--no-playlist",
        "--no-progress",
        "-f", "mp4/best",
        "--max-filesize", "10M",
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
