const config = require('../config');
const { CRAWLER_ENGINES } = require('../config/constants');
const CrawleeCrawler = require('./crawlee/crawleeCrawler');
const PlaywrightCrawler = require('./playwright/playwrightCrawler');

class CrawlerFactory {
  /**
   * Create a crawler instance based on the configured engine
   */
  static createCrawler(engine = null) {
    const crawlerEngine = engine || config.crawler.engine;

    switch (crawlerEngine.toLowerCase()) {
      case CRAWLER_ENGINES.CRAWLEE:
        console.log('Using Crawlee crawler engine');
        return new CrawleeCrawler();
      
      case CRAWLER_ENGINES.PLAYWRIGHT:
        console.log('Using Playwright crawler engine');
        return new PlaywrightCrawler();
      
      default:
        throw new Error(
          `Unknown crawler engine: ${crawlerEngine}. ` +
          `Supported engines: ${Object.values(CRAWLER_ENGINES).join(', ')}`
        );
    }
  }

  /**
   * Get list of supported crawler engines
   */
  static getSupportedEngines() {
    return Object.values(CRAWLER_ENGINES);
  }

  /**
   * Check if an engine is supported
   */
  static isEngineSupported(engine) {
    return Object.values(CRAWLER_ENGINES).includes(engine.toLowerCase());
  }
}

module.exports = CrawlerFactory;
