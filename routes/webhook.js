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
  // Immediately respond 200 OK to Meta
  res.sendStatus(200);

  // Process the message asynchronously
  const body = req.body;

  if (body.object) {
    if (
      body.entry &&
      body.entry[0].changes &&
      body.entry[0].changes[0].value.messages &&
      body.entry[0].changes[0].value.messages[0]
    ) {
      // We pass the change object to the handler
      handleMessage(body.entry[0].changes[0]);
    }
  }
});

module.exports = router;
