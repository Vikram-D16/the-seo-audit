const express = require('express');
const router = express.Router();
const crawlController = require('../controllers/crawl.controller');

// POST /api/crawl - Crawl a website
router.post('/crawl', crawlController.crawl.bind(crawlController));

// GET /api/crawler/info - Get crawler information
router.get('/crawler/info', crawlController.getInfo.bind(crawlController));

module.exports = router;
