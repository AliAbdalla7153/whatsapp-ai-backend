const { getClientConfig } = require('../services/clientConfig');
const { getRelevantFAQ } = require('../services/knowledge');
const { getHistory, saveHistory } = require('../services/memory');
const { generateReply } = require('../services/openai');
const { sendMessage } = require('../services/whatsapp');
const { supabase } = require('../db/supabase');

/**
 * Orchestrates the full pipeline for each incoming message.
 * @param {Object} payload - The Meta webhook payload item.
 */
async function handleMessage(payload) {
  try {
    const value = payload.value;
    if (!value.messages || value.messages.length === 0) return;

    const message = value.messages[0];
    const metadata = value.metadata;

    const from = message.from; // Customer phone number
    const textBody = message.text?.body;
    const phoneNumberId = metadata.phone_number_id;

    if (!textBody) return;

    // 1. Look up client config
    const clientConfig = await getClientConfig(phoneNumberId);
    if (!clientConfig) {
      console.error(`Client not found for phone_number_id: ${phoneNumberId}`);
      return;
    }

    // 2. Check for escalation keywords
    const isEscalation = clientConfig.escalation_keywords.some(keyword => 
      textBody.toLowerCase().includes(keyword.toLowerCase())
    );

    if (isEscalation) {
      const handoverMsg = "I've notified a human teammate to help you with this. They'll be with you shortly.";
      await sendMessage(phoneNumberId, from, handoverMsg);
      
      // Notify human handover number
      if (clientConfig.human_handover_number) {
        const notification = `Escalation from ${from}: "${textBody}"`;
        await sendMessage(phoneNumberId, clientConfig.human_handover_number, notification);
      }
      return;
    }

    // 3. Retrieve conversation history
    const history = await getHistory(phoneNumberId, from);

    // 4. Search knowledge base
    const faqContext = await getRelevantFAQ(clientConfig.id, textBody);

    // 5. Generate AI reply
    const aiReply = await generateReply(clientConfig, history, textBody, faqContext);

    // 6. Save history to Redis
    await saveHistory(
      phoneNumberId, 
      from, 
      { role: 'user', content: textBody }, 
      { role: 'assistant', content: aiReply }
    );

    // 7. Send AI reply back to customer
    await sendMessage(phoneNumberId, from, aiReply);

    // 8. Log the conversation turn to Supabase
    await supabase.from('conversation_logs').insert({
      client_id: clientConfig.id,
      customer_phone: from,
      message_in: textBody,
      message_out: aiReply
    });

  } catch (error) {
    console.error('handleMessage exception:', error);
  }
}

module.exports = { handleMessage };
