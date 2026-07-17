const robotsParser = require('robots-parser');
const UrlNormalizer = require('./urlNormalizer');

class RobotsHandler {
  constructor() {
    this.robotsCache = new Map();
  }

  /**
   * Fetch and parse robots.txt for a domain
   */
  async fetchRobotsTxt(baseUrl) {
    const domain = UrlNormalizer.getDomain(baseUrl);
    
    if (this.robotsCache.has(domain)) {
      return this.robotsCache.get(domain);
    }

    try {
      const robotsUrl = `${domain}/robots.txt`;
      const response = await fetch(robotsUrl);
      
      if (response.ok) {
        const robotsTxt = await response.text();
        const robots = robotsParser(robotsUrl, robotsTxt);
        this.robotsCache.set(domain, robots);
        return robots;
      }
    } catch (error) {
      console.log(`No robots.txt found for ${domain}`);
    }

    // If robots.txt doesn't exist or fails to fetch, allow all
    const permissiveRobots = robotsParser(`${domain}/robots.txt`, 'User-agent: *\nAllow: /');
    this.robotsCache.set(domain, permissiveRobots);
    return permissiveRobots;
  }

  /**
   * Check if URL is allowed by robots.txt
   */
  async isAllowed(url, userAgent = '*') {
    const domain = UrlNormalizer.getDomain(url);
    const robots = await this.fetchRobotsTxt(domain);
    
    return robots.isAllowed(url, userAgent);
  }

  /**
   * Get sitemap URLs from robots.txt
   */
  async getSitemapUrls(baseUrl) {
    const domain = UrlNormalizer.getDomain(baseUrl);
    const robots = await this.fetchRobotsTxt(domain);
    
    try {
      const robotsUrl = `${domain}/robots.txt`;
      const response = await fetch(robotsUrl);
      
      if (response.ok) {
        const robotsTxt = await response.text();
        const sitemapRegex = /^Sitemap:\s*(.+)$/gim;
        const sitemaps = [];
        let match;
        
        while ((match = sitemapRegex.exec(robotsTxt)) !== null) {
          sitemaps.push(match[1].trim());
        }
        
        return sitemaps;
      }
    } catch (error) {
      console.log(`Could not extract sitemaps from robots.txt: ${error.message}`);
    }
    
    return [];
  }

  /**
   * Clear the robots.txt cache
   */
  clearCache() {
    this.robotsCache.clear();
  }
}

module.exports = RobotsHandler;
