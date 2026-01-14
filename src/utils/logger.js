function format(level, message, meta) {
  const base = {
    level,
    message,
    ts: new Date().toISOString(),
  };
  if (meta && typeof meta === 'object') {
    return JSON.stringify({ ...base, ...meta });
  }
  return JSON.stringify(base);
}

const logger = {
  info(message, meta) {
    // eslint-disable-next-line no-console
    console.log(format('info', message, meta));
  },
  warn(message, meta) {
    // eslint-disable-next-line no-console
    console.warn(format('warn', message, meta));
  },
  error(message, meta) {
    // eslint-disable-next-line no-console
    console.error(format('error', message, meta));
  },
};

module.exports = { logger };
