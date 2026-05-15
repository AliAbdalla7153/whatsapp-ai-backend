require('dotenv').config();

/**
 * Sends a text message via Meta Cloud API.
 * @param {string} phoneNumberId - The business phone number ID.
 * @param {string} to - The recipient phone number.
 * @param {string} text - The message content.
 * @returns {Promise<Object>}
 */
async function sendMessage(phoneNumberId, to, text) {
  try {
    const url = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to,
        type: 'text',
        text: { body: text },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('sendMessage error response:', JSON.stringify(data, null, 2));
    }

    return data;
  } catch (error) {
    console.error('sendMessage exception:', error);
    return null;
  }
}

module.exports = { sendMessage };
