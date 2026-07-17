module.exports = {
  EXCLUDED_EXTENSIONS: [
    '.pdf',
    '.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.ico', '.bmp',
    '.mp4', '.avi', '.mov', '.wmv', '.flv', '.mkv', '.webm',
    '.zip', '.rar', '.tar', '.gz', '.7z',
    '.exe', '.dmg', '.pkg',
    '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
    '.mp3', '.wav', '.ogg',
    '.css', '.js', '.json', '.xml', '.txt'
  ],
  
  HTTP_STATUS: {
    OK: 200,
    TOO_MANY_REQUESTS: 429,
    SERVICE_UNAVAILABLE: 503
  },

  CRAWLER_ENGINES: {
    CRAWLEE: 'crawlee',
    PLAYWRIGHT: 'playwright'
  },

  WAIT_UNTIL_OPTIONS: {
    LOAD: 'load',
    DOM_CONTENT_LOADED: 'domcontentloaded',
    NETWORK_IDLE: 'networkidle'
  }
};
