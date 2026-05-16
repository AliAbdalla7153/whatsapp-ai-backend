const express = require('express');
const dotenv = require('dotenv');
const webhookRoutes = require('./routes/webhook');


// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
console.log('Token loaded:', process.env.WHATSAPP_TOKEN?.slice(0, 10) + '...');
// Middleware to parse JSON bodies
// Note: verifyWebhookSignature middleware requires the raw body for hash validation.
// For simplicity, we'll use express.json() and re-stringify in the middleware.
// In a high-traffic production app, you might use a buffer to avoid re-stringifying.
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
// Routes
app.use('/webhook', webhookRoutes);

/**
 * GET /health - Health check for hosting platforms like Railway.
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
