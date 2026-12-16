const fs = require("fs");
require("dotenv").config();
const LOGGER = require("../services/TiktokLogger");
const { Client, Events, GatewayIntentBits } = require("discord.js");
const TikTokDownloadService = require("../services/TikTokDownloadService");
const { extractTikTokUrl } = require("../services/urlValidator");

// MessageContent is a privileged intent: enable it for the bot in the
// Discord developer portal (Bot > Privileged Gateway Intents).
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});
const tiktokDownloadService = new TikTokDownloadService();

const config = {
  deleteMessage: false,
};

const BOT_ID = "971624223418253366";

client.on(Events.Error, (err) => LOGGER.error(err));

client.once(Events.ClientReady, () => {
  LOGGER.info(`Logged in as ${client.user.tag}!`);
});

function removeFile(pathUrl) {
  fs.unlink(pathUrl, (err) => {
    if (err) {
      LOGGER.error(`Error: Failed to delete ${pathUrl}`);
    } else {
      LOGGER.info(`${pathUrl} was deleted.`);
    }
  });
}

client.on(Events.MessageCreate, async (msg) => {
  if (msg.author.id === client.user.id) return;

  if (msg.author.id === BOT_ID) {
    msg.suppressEmbeds(true).catch((err) => LOGGER.error(err));
  }

  const url = extractTikTokUrl(msg.content);
  if (url) {
    // Only messages that trigger an action are logged, and never their content.
    LOGGER.info(`TikTok link from ${msg.author.id} in channel ${msg.channelId}`);
    let pathUrl;
    try {
      pathUrl = await tiktokDownloadService.downloadVideo(url);
    } catch (error) {
      LOGGER.error(`download failed: ${error.message}`);
      msg
        .reply("Sorry, I couldn't fetch that TikTok video.")
        .catch((err) => LOGGER.error(err));
      return;
    }
    try {
      await msg.reply({
        content: `Replaced your link of ${url} with a video :D`,
        files: [{ attachment: pathUrl }],
      });
      if (config.deleteMessage) {
        msg.delete().catch((rejected) => LOGGER.error(rejected));
      }
    } catch (err) {
      LOGGER.error(err);
    } finally {
      removeFile(pathUrl);
    }
  } else if (msg.content === "!tictaco delete toggle") {
    LOGGER.info(`!tictaco delete toggle by ${msg.author.id}`);
    config.deleteMessage = !config.deleteMessage;
    msg
      .reply(`will now ${config.deleteMessage ? "" : "not "}delete message`)
      .catch((err) => LOGGER.error(err));
  } else if (msg.content === "!tictaco help") {
    LOGGER.info(`!tictaco help by ${msg.author.id}`);
    msg
      .reply(
        `\n\`!tictaco delete toggle\`\nDeletes the original message you sent if enabled. Currently set to deleteMessage=\`${config.deleteMessage}\``
      )
      .catch((err) => LOGGER.error(err));
  }
});

client.login(process.env.token);
