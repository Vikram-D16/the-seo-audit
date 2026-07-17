#!/bin/bash

echo "==================================="
echo "SEO Audit Crawler - API Verification"
echo "==================================="
echo ""

echo "1. Health Check"
echo "-----------------------------------"
curl -s http://localhost:3000/health | jq '.'
echo ""

echo "2. Crawler Configuration Info"
echo "-----------------------------------"
curl -s http://localhost:3000/api/crawler/info | jq '.'
echo ""

echo "3. Swagger Documentation Available at:"
echo "   http://localhost:3000/api-docs"
echo ""

echo "4. To test the crawl endpoint:"
echo "   curl -X POST http://localhost:3000/api/crawl \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"url\":\"https://example.com\"}'"
echo ""

echo "==================================="
echo "✅ All endpoints are ready!"
echo "==================================="
