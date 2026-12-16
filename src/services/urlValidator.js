// Strict TikTok URL extraction/validation. URLs are only ever passed to
// yt-dlp as a single argv element (no shell), but we still reject anything
// that is not a plain https TikTok link.

const ALLOWED_HOSTS = new Set(["vm.tiktok.com", "www.tiktok.com"]);
const SAFE_URL_CHARS = /^[A-Za-z0-9\-._~:/?#@!$&'()*+,;=%]+$/;
// Candidate links inside a message; stops at whitespace, quotes and angle brackets.
const LINK_REGEX = /https:\/\/(?:vm|www)\.tiktok\.com\/[^\s"'<>`\\]+/i;

function parseTikTokUrl(input) {
  if (typeof input !== "string" || input.length === 0 || input.length > 300) {
    return null;
  }
  if (!SAFE_URL_CHARS.test(input)) return null;
  let u;
  try {
    u = new URL(input);
  } catch (e) {
    return null;
  }
  if (u.protocol !== "https:") return null;
  if (!ALLOWED_HOSTS.has(u.hostname)) return null;
  if (u.username || u.password || u.port) return null;
  if (u.pathname === "/" || u.pathname === "") return null;
  if (u.hostname === "www.tiktok.com" && !/^\/@[\w.-]+\/video\/\d+\/?$/.test(u.pathname)) {
    return null;
  }
  if (u.hostname === "vm.tiktok.com" && !/^\/[\w-]+\/?$/.test(u.pathname)) {
    return null;
  }
  return u.href;
}

// Returns a validated TikTok URL found in message text, or null.
function extractTikTokUrl(text) {
  if (typeof text !== "string") return null;
  const match = LINK_REGEX.exec(text);
  if (!match) return null;
  return parseTikTokUrl(match[0]);
}

module.exports = { parseTikTokUrl, extractTikTokUrl, LINK_REGEX };
