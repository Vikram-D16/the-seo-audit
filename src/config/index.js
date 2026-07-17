require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  crawler: {
    engine: process.env.CRAWLER_ENGINE || 'crawlee',
    waitUntil: process.env.WAIT_UNTIL || 'domcontentloaded',
    waitAfterLoadMs: parseInt(process.env.WAIT_AFTER_LOAD_MS) || 500,
    maxDepth: parseInt(process.env.MAX_DEPTH) || 3,
    maxPages: parseInt(process.env.MAX_PAGES) || 500,
    requestDelayMs: parseInt(process.env.REQUEST_DELAY_MS) || 100,
    pageTimeoutMs: parseInt(process.env.PAGE_TIMEOUT_MS) || 15000,
    maxRetries: parseInt(process.env.MAX_RETRIES) || 1,
    retryStatusCodes: (process.env.RETRY_STATUS_CODES || '429,503')
      .split(',')
      .map(code => parseInt(code.trim()))
  }
};
