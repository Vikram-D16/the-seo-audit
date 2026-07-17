# SEO Audit Crawler - Phase 1

A production-ready Node.js web crawler API for extracting page information from websites. This is Phase 1 of an SEO Audit Agent - focused solely on crawling and data extraction without any SEO analysis.

## Features

- **Dual Crawler Engines**: Switch between Crawlee and Playwright implementations via environment variable
- **Factory Pattern**: Clean architecture allowing easy extension
- **Sitemap Support**: Automatically discovers and uses sitemap.xml
- **Robots.txt Compliance**: Respects robots.txt rules
- **Configurable Behavior**: Control depth, page limits, delays, and timeouts
- **Smart URL Handling**: Deduplication, normalization, and internal link filtering
- **Retry Logic**: Automatic retries for HTTP 429 and 503 errors
- **Comprehensive Data Extraction**: Title, meta, headings, links, images, and body content
- **Swagger Documentation**: Full API documentation at `/api-docs`
- **Docker Support**: Production-ready containerization

## Tech Stack

- Node.js 18+
- Express.js
- Crawlee (with PlaywrightCrawler)
- Playwright
- Swagger UI

## Installation

### Local Development

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

### Docker

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## Configuration

Configure the crawler using environment variables in `.env`:

```env
# Server
PORT=3000
NODE_ENV=development

# Crawler Engine (crawlee or playwright)
CRAWLER_ENGINE=crawlee

# Page Load Strategy (load, domcontentloaded, networkidle)
WAIT_UNTIL=networkidle

# Additional wait after page load (ms)
WAIT_AFTER_LOAD_MS=3000

# Crawl Limits
MAX_DEPTH=3
MAX_PAGES=500
REQUEST_DELAY_MS=1000
PAGE_TIMEOUT_MS=15000

# Retry Configuration
MAX_RETRIES=1
RETRY_STATUS_CODES=429,503
```

### Crawler Engines

**Crawlee** (`CRAWLER_ENGINE=crawlee`):
- Uses Crawlee's PlaywrightCrawler
- Built-in request queue management
- Automatic state persistence
- Better for large-scale crawls

**Playwright** (`CRAWLER_ENGINE=playwright`):
- Pure Playwright implementation
- Custom recursive crawling
- Simpler, more transparent logic
- Better for smaller crawls or custom behavior

## API Endpoints

### POST /api/crawl

Crawl a website and extract page information.

**Request:**
```json
{
  "url": "https://example.com"
}
```

**Response:**
```json
{
  "success": true,
  "crawlTimeMs": 12500,
  "pagesDiscovered": 45,
  "pagesVisited": 42,
  "failedPages": 3,
  "retryCount": 2,
  "maxDepthReached": 3,
  "results": [
    {
      "url": "https://example.com",
      "status": 200,
      "depth": 0,
      "title": "Example Domain",
      "metaDescription": "Example description",
      "canonical": "https://example.com",
      "h1": ["Example Heading"],
      "links": ["https://example.com/about"],
      "images": [
        {
          "src": "https://example.com/image.jpg",
          "alt": "Example image"
        }
      ],
      "bodyText": "Page content...",
      "bodyWordCount": 150,
      "responseTimeMs": 234
    }
  ]
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "success": true,
  "message": "SEO Audit Crawler API is running",
  "timestamp": "2026-07-16T10:30:00.000Z"
}
```

### GET /api/crawler/info

Get current crawler configuration.

## Project Structure

```
src/
├── app.js                          # Express app setup
├── server.js                       # Server entry point
├── config/
│   ├── index.js                    # Configuration loader
│   └── constants.js                # Constants and enums
├── routes/
│   ├── index.js                    # Route aggregator
│   └── crawl.routes.js             # Crawl routes
├── controllers/
│   └── crawl.controller.js         # Crawl controller
├── services/
│   └── crawl.service.js            # Business logic
├── crawler/
│   ├── crawlerFactory.js           # Factory for crawler instances
│   ├── crawlee/
│   │   └── crawleeCrawler.js       # Crawlee implementation
│   ├── playwright/
│   │   └── playwrightCrawler.js    # Playwright implementation
│   └── common/
│       ├── robots.js               # Robots.txt handler
│       ├── sitemap.js              # Sitemap parser
│       ├── urlNormalizer.js        # URL utilities
│       └── pageExtractor.js        # Page data extraction
├── middleware/
│   └── errorHandler.js             # Error handling
└── swagger/
    └── swagger.json                # OpenAPI specification
```

## Crawling Behavior

- **Max Depth**: 3 levels deep from start URL
- **Max Pages**: 500 pages per crawl
- **Request Delay**: 1 second between requests
- **Page Timeout**: 15 seconds per page
- **Retry Policy**: Retry once for HTTP 429 and 503
- **URL Filtering**:
  - Internal URLs only
  - Skips PDFs, images, videos, and other non-HTML resources
  - Removes duplicates and URL fragments
  - Normalizes trailing slashes

## Workflow

1. **Sitemap Discovery**: Checks robots.txt for sitemap URLs
2. **Sitemap Parsing**: Parses sitemap.xml if available
3. **Queue Building**: Uses sitemap URLs or starts from homepage
4. **Robots.txt Check**: Verifies each URL is allowed
5. **Page Load**: Waits for configured load state + additional delay
6. **Data Extraction**: Extracts all page information
7. **Link Discovery**: Finds and normalizes internal links
8. **Recursive Crawl**: Enqueues new links within depth limit

## Data Extraction

For each page, the crawler extracts:

- **URL**: Normalized page URL
- **Status**: HTTP status code
- **Depth**: Distance from start URL
- **Title**: `<title>` tag content
- **Meta Description**: `<meta name="description">` content
- **Canonical**: `<link rel="canonical">` href
- **H1 Headings**: All `<h1>` text content
- **Links**: Internal links only
- **Images**: All images with src and alt attributes
- **Body Text**: Extracted text content
- **Word Count**: Number of words in body
- **Response Time**: Page load time in milliseconds

## API Documentation

Full interactive API documentation is available at:
```
http://localhost:3000/api-docs
```

## Usage Example

```bash
# Start the server
npm run dev

# Crawl a website
curl -X POST http://localhost:3000/api/crawl \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Check crawler info
curl http://localhost:3000/api/crawler/info
```

## Future Phases

This is Phase 1 - crawling and data extraction only. Future phases will add:

- Phase 2: SEO analysis engine
- Phase 3: Airtable integration
- Phase 4: Report generation

The architecture is designed to easily consume the extracted page data for SEO analysis without modifying the crawler.

## Development

```bash
# Install dependencies
npm install

# Run in development mode with auto-reload
npm run dev

# Run in production mode
npm start
```

## License

ISC
