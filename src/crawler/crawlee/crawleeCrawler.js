const { PlaywrightCrawler } = require('crawlee');
const config = require('../../config');
const UrlNormalizer = require('../common/urlNormalizer');
const PageExtractor = require('../common/pageExtractor');
const RobotsHandler = require('../common/robots');
const SitemapParser = require('../common/sitemap');

class CrawleeCrawler {
  constructor() {
    this.results = [];
    this.visited = new Set();
    this.failed = new Set();
    this.discovered = new Set();
    this.retryCount = 0;
    this.maxDepthReached = 0;
    this.baseDomain = null;
    this.robotsHandler = new RobotsHandler();
    this.sitemapParser = new SitemapParser();
  }

  async crawl(startUrl) {
    const startTime = Date.now();
    this.baseDomain = UrlNormalizer.getDomain(startUrl);
    const normalizedStartUrl = UrlNormalizer.normalize(startUrl);

    this.results = [];
    this.visited = new Set();
    this.failed = new Set();
    this.discovered = new Set([normalizedStartUrl]);
    this.retryCount = 0;
    this.maxDepthReached = 0;

    try {
      // Try to get URLs from sitemap first
      const sitemapUrls = await this.robotsHandler.getSitemapUrls(this.baseDomain);
      const urlsFromSitemap = await this.sitemapParser.getUrls(this.baseDomain, sitemapUrls);

      // Build initial URL queue
      const initialUrls = [];
      
      if (urlsFromSitemap.length > 0) {
        console.log(`Found ${urlsFromSitemap.length} URLs in sitemap`);
        urlsFromSitemap.forEach(url => this.discovered.add(url));
        initialUrls.push(...urlsFromSitemap.slice(0, config.crawler.maxPages));
      } else {
        console.log('No sitemap found, starting from homepage');
        initialUrls.push(normalizedStartUrl);
      }

      // Store 'this' reference for use in handlers
      const self = this;

      // Create Crawlee crawler
      const crawler = new PlaywrightCrawler({
      maxRequestsPerCrawl: config.crawler.maxPages,
      maxConcurrency: 20, // Sequential to respect delay
      requestHandlerTimeoutSecs: config.crawler.pageTimeoutMs / 1000,
      
      async requestHandler({ page, request, enqueueLinks }) {
        const url = request.url;
        const depth = request.userData.depth || 0;
        const requestStart = Date.now();

        try {
          // Check depth limit
          if (depth > config.crawler.maxDepth) {
            return;
          }

          // Check robots.txt
          const isAllowed = await self.robotsHandler.isAllowed(url);
          if (!isAllowed) {
            console.log(`Blocked by robots.txt: ${url}`);
            return;
          }

          // Wait for page load
          await page.waitForLoadState(config.crawler.waitUntil, {
            timeout: config.crawler.pageTimeoutMs
          });

          // Additional wait
          if (config.crawler.waitAfterLoadMs > 0) {
            await page.waitForTimeout(config.crawler.waitAfterLoadMs);
          }

          const responseTimeMs = Date.now() - requestStart;
          const status = 200;

          // Extract page data
          const pageData = await PageExtractor.extractPageData(
            page,
            url,
            depth,
            responseTimeMs,
            status
          );

          // Filter to only internal links
          pageData.links = PageExtractor.filterInternalLinks(pageData.links, self.baseDomain);

          self.results.push(pageData);
          self.visited.add(url);
          self.maxDepthReached = Math.max(self.maxDepthReached, depth);

          // Enqueue internal links if within depth limit
          if (depth < config.crawler.maxDepth && self.visited.size < config.crawler.maxPages) {
            for (const link of pageData.links) {
              const normalizedLink = UrlNormalizer.normalize(link);
              
              if (normalizedLink && 
                  !self.visited.has(normalizedLink) && 
                  !self.discovered.has(normalizedLink) &&
                  UrlNormalizer.isInternal(normalizedLink, self.baseDomain) &&
                  !UrlNormalizer.shouldExclude(normalizedLink)) {
                
                self.discovered.add(normalizedLink);
                
                await enqueueLinks({
                  urls: [normalizedLink],
                  userData: { depth: depth + 1 }
                });
              }
            }
          }

          // Delay between requests
          if (config.crawler.requestDelayMs > 0) {
            await page.waitForTimeout(config.crawler.requestDelayMs);
          }

        } catch (error) {
          console.error(`Error crawling ${url}:`, error.message);
          self.failed.add(url);
        }
      },

      async failedRequestHandler({ request }, error) {
        const url = request.url;
        console.error(`Failed to crawl ${url}:`, error.message);
        self.failed.add(url);
        
        // Handle retries for specific status codes
        if (request.retryCount < config.crawler.maxRetries) {
          self.retryCount++;
        }
      },

      launchContext: {
        launchOptions: {
          headless: true,
          timeout: config.crawler.pageTimeoutMs
        }
      }
    });

      // Run the crawler
      try {
        await crawler.run(initialUrls.map(url => ({ 
          url, 
          userData: { depth: 0 } 
        })));
      } catch (crawlerError) {
        console.error('Crawler run error:', crawlerError);
        throw crawlerError;
      }

      const endTime = Date.now();

      return {
        success: true,
        crawlTimeMs: endTime - startTime,
        pagesDiscovered: this.discovered.size,
        pagesVisited: this.visited.size,
        failedPages: this.failed.size,
        retryCount: this.retryCount,
        maxDepthReached: this.maxDepthReached,
        results: this.results
      };

    } catch (error) {
      const endTime = Date.now();
      console.error('Crawl error:', error.message);
      console.error('Error stack:', error.stack);

      return {
        success: false,
        error: error.message || 'Crawl failed',
        crawlTimeMs: endTime - startTime,
        pagesDiscovered: this.discovered.size,
        pagesVisited: this.visited.size,
        failedPages: this.failed.size,
        retryCount: this.retryCount,
        maxDepthReached: this.maxDepthReached,
        results: this.results
      };
    }
  }
}

module.exports = CrawleeCrawler;
