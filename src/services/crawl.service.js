const CrawlerFactory = require('../crawler/crawlerFactory');
const UrlNormalizer = require('../crawler/common/urlNormalizer');

class CrawlService {
  /**
   * Crawl a website and return extracted page data
   */
  async crawlWebsite(url) {
    // Validate URL
    if (!url) {
      throw new Error('URL is required');
    }

    if (!UrlNormalizer.isValid(url)) {
      throw new Error('Invalid URL format');
    }

    // Normalize URL
    const normalizedUrl = UrlNormalizer.normalize(url);

    console.log(`Starting crawl for: ${normalizedUrl}`);

    // Create crawler instance
    const crawler = CrawlerFactory.createCrawler();

    // Execute crawl
    const result = await crawler.crawl(normalizedUrl);

    console.log(`Crawl completed: ${result.pagesVisited} pages visited, ${result.failedPages} failed`);

    return result;
  }

  /**
   * Get crawler engine information
   */
  getCrawlerInfo() {
    const supportedEngines = CrawlerFactory.getSupportedEngines();
    const config = require('../config');

    return {
      currentEngine: config.crawler.engine,
      supportedEngines,
      configuration: {
        maxDepth: config.crawler.maxDepth,
        maxPages: config.crawler.maxPages,
        requestDelayMs: config.crawler.requestDelayMs,
        pageTimeoutMs: config.crawler.pageTimeoutMs,
        waitUntil: config.crawler.waitUntil,
        waitAfterLoadMs: config.crawler.waitAfterLoadMs,
        maxRetries: config.crawler.maxRetries,
        retryStatusCodes: config.crawler.retryStatusCodes
      }
    };
  }
}

module.exports = new CrawlService();
