const express = require('express');
const swaggerUi = require('swagger-ui-express');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const swaggerDocument = require('./swagger/swagger.json');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SEO Audit Crawler API is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api', routes);

// Error Handler
app.use(errorHandler);

module.exports = app;
