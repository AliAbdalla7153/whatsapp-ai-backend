const express = require('express');
const router = express.Router();
const { handleMessage } = require('../controllers/messageHandler');
const { verifyWebhookSignature } = require('../middleware/verifyWebhook');
require('dotenv').config();

/**
 * GET handler for Meta webhook verification.
 */
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
      console.log('Webhook verified');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

/**
 * POST handler for Meta webhook messages.
 */
router.post('/', verifyWebhookSignature, (req, res) => {
  res.sendStatus(200);

  const body = req.body;

  if (body.object) {
    const changes = body.entry?.[0]?.changes?.[0];
    const value = changes?.value;

    // Skip status updates (sent, delivered, read)
    if (value?.statuses && !value?.messages) return;

    if (value?.messages?.[0]) {
      handleMessage(changes);
    }
  }
});
module.exports = router;
