const test = require("node:test");
const assert = require("node:assert");
const { parseTikTokUrl, extractTikTokUrl } = require("../src/services/urlValidator");

test("accepts valid TikTok links", () => {
  assert.ok(parseTikTokUrl("https://vm.tiktok.com/ZMabc123/"));
  assert.ok(parseTikTokUrl("https://www.tiktok.com/@some.user/video/7123456789012345678"));
});

test("rejects malicious / invalid input", () => {
  for (const bad of [
    'https://vm.tiktok.com/x";touch /tmp/p;"',
    "https://vm.tiktok.com/x;touch /tmp/p",
    "https://vm.tiktok.com/$(id)",
    "https://vm.tiktok.com/x`id`",
    "http://vm.tiktok.com/abc",
    "https://evil.com/https://vm.tiktok.com/abc",
    "https://vm.tiktok.com.evil.com/abc",
    "https://user@vm.tiktok.com/abc",
    "https://vm.tiktok.com:444/abc",
    "https://vm.tiktok.com/",
    "https://www.tiktok.com/@u/video/abc",
    "https://vm.tiktok.com/a b",
    "--exec=id",
    "", null, undefined, 42,
  ]) {
    assert.strictEqual(parseTikTokUrl(bad), null, String(bad));
  }
});

test("extracts links from messages and stops at quotes/whitespace", () => {
  assert.strictEqual(extractTikTokUrl("look https://vm.tiktok.com/ZMabc123/ lol"), "https://vm.tiktok.com/ZMabc123/");
  assert.strictEqual(extractTikTokUrl('https://vm.tiktok.com/x";touch /tmp/p;"'), "https://vm.tiktok.com/x");
  assert.strictEqual(extractTikTokUrl("no link here"), null);
  assert.strictEqual(extractTikTokUrl("see vm.tiktok.com/abc"), null);
});

test("accepts vt.tiktok.com and www.tiktok.com/t/<code>", () => {
  assert.ok(parseTikTokUrl("https://vt.tiktok.com/ZSabc123/"));
  assert.ok(parseTikTokUrl("https://www.tiktok.com/t/ZTabc123/"));
});

test("strips trailing punctuation", () => {
  assert.strictEqual(extractTikTokUrl("(https://vm.tiktok.com/ZMabc123/)!"), "https://vm.tiktok.com/ZMabc123/");
  assert.strictEqual(extractTikTokUrl("wow https://vm.tiktok.com/ZMabc123."), "https://vm.tiktok.com/ZMabc123");
});

test("uses the first valid link when an earlier candidate is invalid", () => {
  assert.strictEqual(
    extractTikTokUrl("https://vm.tiktok.com/ then https://vt.tiktok.com/ZSok/"),
    "https://vt.tiktok.com/ZSok/"
  );
});
