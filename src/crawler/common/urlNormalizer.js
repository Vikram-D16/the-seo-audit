const { URL } = require('url');
const { EXCLUDED_EXTENSIONS } = require('../../config/constants');

class UrlNormalizer {
  /**
   * Normalize a URL by removing fragments and handling trailing slashes
   */
  static normalize(urlString) {
    try {
      const url = new URL(urlString);
      
      // Remove fragment
      url.hash = '';
      
      // Normalize pathname - remove trailing slash unless it's the root
      if (url.pathname !== '/' && url.pathname.endsWith('/')) {
        url.pathname = url.pathname.slice(0, -1);
      }
      
      return url.href;
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if URL is internal to the base domain
   */
  static isInternal(urlString, baseDomain) {
    try {
      const url = new URL(urlString);
      const base = new URL(baseDomain);
      
      return url.hostname === base.hostname;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if URL should be excluded based on file extension
   */
  static shouldExclude(urlString) {
    try {
      const url = new URL(urlString);
      const pathname = url.pathname.toLowerCase();
      
      return EXCLUDED_EXTENSIONS.some(ext => pathname.endsWith(ext));
    } catch (error) {
      return true;
    }
  }

  /**
   * Extract domain from URL
   */
  static getDomain(urlString) {
    try {
      const url = new URL(urlString);
      return `${url.protocol}//${url.hostname}`;
    } catch (error) {
      return null;
    }
  }

  /**
   * Resolve relative URL against base URL
   */
  static resolve(baseUrl, relativeUrl) {
    try {
      return new URL(relativeUrl, baseUrl).href;
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if URL is valid
   */
  static isValid(urlString) {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  }
}

module.exports = UrlNormalizer;
