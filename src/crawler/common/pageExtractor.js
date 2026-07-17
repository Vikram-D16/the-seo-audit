class PageExtractor {
  /**
   * Extract page data from a Playwright page object
   */
  static async extractPageData(page, url, depth, responseTimeMs, status = 200) {
    try {
      // Extract all data in parallel for efficiency
      const [title, metaDescription, canonical, h1Array, links, images, bodyText] = await Promise.all([
        page.title().catch(() => ''),
        page.$eval('meta[name="description"]', el => el.content).catch(() => ''),
        page.$eval('link[rel="canonical"]', el => el.href).catch(() => ''),
        page.$$eval('h1', elements => elements.map(el => el.textContent.trim())).catch(() => []),
        page.$$eval('a[href]', elements => 
          elements.map(el => el.href).filter(href => href && href.startsWith('http'))
        ).catch(() => []),
        page.$$eval('img', elements => 
          elements.map(el => ({
            src: el.src || '',
            alt: el.alt || ''
          }))
        ).catch(() => []),
        page.$eval('body', el => el.innerText).catch(() => '')
      ]);

      // Count words in body text
      const bodyWordCount = bodyText
        .trim()
        .split(/\s+/)
        .filter(word => word.length > 0)
        .length;

      return {
        url,
        status,
        depth,
        title: title || '',
        metaDescription: metaDescription || '',
        canonical: canonical || '',
        h1: h1Array,
        links,
        images,
        bodyText,
        bodyWordCount,
        responseTimeMs
      };
    } catch (error) {
      console.error(`Error extracting page data from ${url}:`, error.message);
      
      // Return minimal data on error
      return {
        url,
        status,
        depth,
        title: '',
        metaDescription: '',
        canonical: '',
        h1: [],
        links: [],
        images: [],
        bodyText: '',
        bodyWordCount: 0,
        responseTimeMs
      };
    }
  }

  /**
   * Filter links to only include internal ones
   */
  static filterInternalLinks(links, baseDomain) {
    const UrlNormalizer = require('./urlNormalizer');
    
    return links.filter(link => 
      UrlNormalizer.isInternal(link, baseDomain) && 
      !UrlNormalizer.shouldExclude(link)
    );
  }

  /**
   * Extract and normalize all links from a page
   */
  static async extractLinks(page, baseDomain) {
    try {
      const links = await page.$$eval('a[href]', elements => 
        elements.map(el => el.href).filter(href => href && href.startsWith('http'))
      );

      const UrlNormalizer = require('./urlNormalizer');
      const normalizedLinks = links
        .map(link => UrlNormalizer.normalize(link))
        .filter(link => link && UrlNormalizer.isInternal(link, baseDomain) && !UrlNormalizer.shouldExclude(link));

      return [...new Set(normalizedLinks)]; // Remove duplicates
    } catch (error) {
      console.error('Error extracting links:', error.message);
      return [];
    }
  }
}

module.exports = PageExtractor;
