const express = require('express');
const router = express.Router();
const crawlRoutes = require('./crawl.routes');

// Mount crawl routes
router.use('/', crawlRoutes);

module.exports = router;
