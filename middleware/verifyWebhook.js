const crypto = require('crypto');
require('dotenv').config();

function verifyWebhookSignature(req, res, next) {
  const signature = req.headers['x-hub-signature-256'];
  const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

  if (!signature) {
    console.error('Missing x-hub-signature-256 header');
    return res.status(403).send('Forbidden');
  }

  if (!WEBHOOK_SECRET) {
    console.error('WEBHOOK_SECRET is not defined in environment');
    return res.status(500).send('Internal Server Error');
  }

  const elements = signature.split('=');
  const signatureHash = elements[1];
  const expectedHash = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(req.rawBody)
    .digest('hex');

  if (signatureHash !== expectedHash) {
    console.error('Invalid signature');
    return res.status(403).send('Forbidden');
  }

  next();
}

module.exports = { verifyWebhookSignature };