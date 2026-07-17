const { chromium } = require('playwright');
const config = require('../../config');
const UrlNormalizer = require('../common/urlNormalizer');
const PageExtractor = require('../common/pageExtractor');
const RobotsHandler = require('../common/robots');
const SitemapParser = require('../common/sitemap');

class PlaywrightCrawler {
  constructor() {
    this.results = [];
    this.visited = new Set();
    this.failed = new Set();
    this.discovered = new Set();
    this.queue = [];
    this.retryCount = 0;
    this.maxDepthReached = 0;
    this.baseDomain = null;
    this.robotsHandler = new RobotsHandler();
    this.sitemapParser = new SitemapParser();
    this.browser = null;
    this.context = null;
  }

  async crawl(startUrl) {
    const startTime = Date.now();
    this.baseDomain = UrlNormalizer.getDomain(startUrl);
    const normalizedStartUrl = UrlNormalizer.normalize(startUrl);

    this.results = [];
    this.visited = new Set();
    this.failed = new Set();
    this.discovered = new Set([normalizedStartUrl]);
    this.queue = [];
    this.retryCount = 0;
    this.maxDepthReached = 0;

    try {
      // Launch browser
      this.browser = await chromium.launch({
        headless: true,
        timeout: config.crawler.pageTimeoutMs
      });

      this.context = await this.browser.newContext({
        userAgent: 'Mozilla/5.0 (compatible; SEO-Audit-Bot/1.0)'
      });

      // Try to get URLs from sitemap first
      const sitemapUrls = await this.robotsHandler.getSitemapUrls(this.baseDomain);
      const urlsFromSitemap = await this.sitemapParser.getUrls(this.baseDomain, sitemapUrls);

      // Build initial queue
      if (urlsFromSitemap.length > 0) {
        console.log(`Found ${urlsFromSitemap.length} URLs in sitemap`);
        
        urlsFromSitemap.forEach(url => {
          this.discovered.add(url);
          this.queue.push({ url, depth: 0 });
        });
      } else {
        console.log('No sitemap found, starting from homepage');
        this.queue.push({ url: normalizedStartUrl, depth: 0 });
      }

      // Process queue
      while (this.queue.length > 0 && this.visited.size < config.crawler.maxPages) {
        const { url, depth } = this.queue.shift();

        // Skip if already visited or depth exceeded
        if (this.visited.has(url) || depth > config.crawler.maxDepth) {
          continue;
        }

        await this.crawlPage(url, depth);

        // Delay between requests
        if (config.crawler.requestDelayMs > 0 && this.queue.length > 0) {
          await this.delay(config.crawler.requestDelayMs);
        }
      }

    } catch (error) {
      console.error('Crawl error:', error);
      
      // Clean up on error
      if (this.context) {
        await this.context.close().catch(() => {});
      }
      if (this.browser) {
        await this.browser.close().catch(() => {});
      }

      const endTime = Date.now();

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

    } finally {
      // Clean up
      if (this.context) {
        await this.context.close().catch(() => {});
      }
      if (this.browser) {
        await this.browser.close().catch(() => {});
      }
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
  }

  async crawlPage(url, depth, retryCount = 0) {
    const requestStart = Date.now();
    let page = null;

    try {
      // Check robots.txt
      const isAllowed = await this.robotsHandler.isAllowed(url);
      if (!isAllowed) {
        console.log(`Blocked by robots.txt: ${url}`);
        return;
      }

      page = await this.context.newPage();
      
      // Set timeout
      page.setDefaultTimeout(config.crawler.pageTimeoutMs);

      // Navigate to page
      const response = await page.goto(url, {
        waitUntil: config.crawler.waitUntil,
        timeout: config.crawler.pageTimeoutMs
      });

      const status = response ? response.status() : 0;

      // Handle retry-able status codes
      if (config.crawler.retryStatusCodes.includes(status) && retryCount < config.crawler.maxRetries) {
        console.log(`Retrying ${url} (status ${status}), attempt ${retryCount + 1}`);
        await page.close();
        this.retryCount++;
        await this.delay(2000); // Wait before retry
        return await this.crawlPage(url, depth, retryCount + 1);
      }

      // Additional wait after load
      if (config.crawler.waitAfterLoadMs > 0) {
        await page.waitForTimeout(config.crawler.waitAfterLoadMs);
      }

      const responseTimeMs = Date.now() - requestStart;

      // Extract page data
      const pageData = await PageExtractor.extractPageData(
        page,
        url,
        depth,
        responseTimeMs,
        status
      );

      // Filter to only internal links
      pageData.links = PageExtractor.filterInternalLinks(pageData.links, this.baseDomain);

      this.results.push(pageData);
      this.visited.add(url);
      this.maxDepthReached = Math.max(this.maxDepthReached, depth);

      console.log(`Crawled [${depth}] ${url} - ${status} (${this.visited.size}/${this.discovered.size})`);

      // Add discovered links to queue if within depth limit
      if (depth < config.crawler.maxDepth) {
        for (const link of pageData.links) {
          const normalizedLink = UrlNormalizer.normalize(link);
          
          if (normalizedLink && 
              !this.visited.has(normalizedLink) && 
              !this.discovered.has(normalizedLink) &&
              UrlNormalizer.isInternal(normalizedLink, this.baseDomain) &&
              !UrlNormalizer.shouldExclude(normalizedLink)) {
            
            this.discovered.add(normalizedLink);
            this.queue.push({ url: normalizedLink, depth: depth + 1 });
          }
        }
      }

    } catch (error) {
      console.error(`Error crawling ${url}:`, error.message);
      this.failed.add(url);
      
      // Retry on error if not exceeded retry limit
      if (retryCount < config.crawler.maxRetries) {
        console.log(`Retrying ${url} after error, attempt ${retryCount + 1}`);
        if (page) await page.close();
        this.retryCount++;
        await this.delay(2000);
        return await this.crawlPage(url, depth, retryCount + 1);
      }
      
    } finally {
      if (page) {
        await page.close();
      }
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = PlaywrightCrawler;
