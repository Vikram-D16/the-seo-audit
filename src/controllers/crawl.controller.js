const crawlService = require('../services/crawl.service');

class CrawlController {
  /**
   * POST /api/crawl
   * Crawl a website and return extracted page data
   */
  async crawl(req, res, next) {
    try {
      const { url } = req.body;
      console.log(`Received crawl request for URL: ${url}`);
      
      if (!url) {
        return res.status(400).json({
          success: false,
          error: 'URL is required in request body'
        });
      }

      const result = await crawlService.crawlWebsite(url);

      // Check if crawl was successful
      if (result.success === false) {
        return res.status(500).json(result);
      }

      res.status(200).json(result);
    } catch (error) {
      console.error('Controller error:', error);
      next(error);
    }
  }

  /**
   * GET /api/crawler/info
   * Get information about the crawler configuration
   */
  async getInfo(req, res, next) {
    try {
      const info = crawlService.getCrawlerInfo();
      
      res.status(200).json({
        success: true,
        data: info
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CrawlController();
