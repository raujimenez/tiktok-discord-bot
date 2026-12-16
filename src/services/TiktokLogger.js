const log4js = require("log4js");

// LOG_TO_STDOUT=1 (set in the Dockerfile) logs to the console instead of a file.
const toStdout = !!process.env.LOG_TO_STDOUT;

log4js.configure({
  appenders: {
    logger: toStdout
      ? { type: "stdout" }
      : { type: "file", filename: "log/output.log" },
  },
  categories: {
    default: {
      appenders: ["logger"],
      level: "info",
    },
  },
});

module.exports = log4js.getLogger("logger");
