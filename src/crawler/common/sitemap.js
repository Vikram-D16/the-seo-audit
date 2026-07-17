const xml2js = require('xml2js');
const UrlNormalizer = require('./urlNormalizer');

class SitemapParser {
  /**
   * Fetch and parse sitemap.xml
   */
  async parseSitemap(sitemapUrl) {
    const urls = [];
    
    try {
      const response = await fetch(sitemapUrl);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch sitemap: ${response.status}`);
      }
      
      const xml = await response.text();
      const parser = new xml2js.Parser();
      const result = await parser.parseStringPromise(xml);
      
      // Handle sitemap index (contains other sitemaps)
      if (result.sitemapindex) {
        const sitemaps = result.sitemapindex.sitemap || [];
        
        for (const sitemap of sitemaps) {
          if (sitemap.loc && sitemap.loc[0]) {
            const childUrls = await this.parseSitemap(sitemap.loc[0]);
            urls.push(...childUrls);
          }
        }
      }
      
      // Handle regular sitemap (contains URLs)
      if (result.urlset) {
        const urlEntries = result.urlset.url || [];
        
        for (const entry of urlEntries) {
          if (entry.loc && entry.loc[0]) {
            const normalizedUrl = UrlNormalizer.normalize(entry.loc[0]);
            if (normalizedUrl && !UrlNormalizer.shouldExclude(normalizedUrl)) {
              urls.push(normalizedUrl);
            }
          }
        }
      }
    } catch (error) {
      console.log(`Error parsing sitemap ${sitemapUrl}: ${error.message}`);
    }
    
    return urls;
  }

  /**
   * Try to fetch sitemap from common locations
   */
  async findSitemap(baseUrl) {
    const domain = UrlNormalizer.getDomain(baseUrl);
    const commonPaths = [
      '/sitemap.xml',
      '/sitemap_index.xml',
      '/sitemap1.xml'
    ];
    
    for (const path of commonPaths) {
      try {
        const sitemapUrl = `${domain}${path}`;
        const response = await fetch(sitemapUrl, { method: 'HEAD' });
        
        if (response.ok) {
          console.log(`Found sitemap at: ${sitemapUrl}`);
          return sitemapUrl;
        }
      } catch (error) {
        continue;
      }
    }
    
    return null;
  }

  /**
   * Get all URLs from sitemap
   */
  async getUrls(baseUrl, sitemapUrls = []) {
    const allUrls = new Set();
    
    // Try provided sitemap URLs first (e.g., from robots.txt)
    for (const sitemapUrl of sitemapUrls) {
      const urls = await this.parseSitemap(sitemapUrl);
      urls.forEach(url => allUrls.add(url));
    }
    
    // If no sitemaps provided or found, try common locations
    if (allUrls.size === 0) {
      const sitemapUrl = await this.findSitemap(baseUrl);
      
      if (sitemapUrl) {
        const urls = await this.parseSitemap(sitemapUrl);
        urls.forEach(url => allUrls.add(url));
      }
    }
    
    return Array.from(allUrls);
  }
}

module.exports = SitemapParser;
