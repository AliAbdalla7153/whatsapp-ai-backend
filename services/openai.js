const { OpenAI } = require('openai');
require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generates a reply using GPT-4o based on client config, context, and history.
 * @param {Object} clientConfig - The client's business configuration.
 * @param {Array} history - Previous messages from Redis.
 * @param {string} userMessage - Current message from the customer.
 * @param {Array} faqContext - Relevant FAQ chunks from vector search.
 * @returns {Promise<string>}
 */
async function generateReply(clientConfig, history, userMessage, faqContext) {
  try {
    const servicesList = clientConfig.services
      .map(s => `- ${s.name}: ${s.price} (${s.duration})`)
      .join('\n');

    const faqContent = faqContext.map(c => c.content).join('\n\n');

    const systemPrompt = `You are a helpful assistant for ${clientConfig.business_name}. 
Always respond in ${clientConfig.language} — if the customer writes in Arabic, reply in Arabic; if in English, reply in English.
Your tone is ${clientConfig.tone}.

Services offered:
${servicesList}

Working hours: ${JSON.stringify(clientConfig.working_hours)}

To book an appointment, always share this link: ${clientConfig.booking_url}

Relevant information from our knowledge base:
${faqContent}

Rules you must always follow:
- Never invent prices, services, or availability not listed above
- If asked about something you don't know, say you will check with the team and ask them to call or WhatsApp directly
- If the customer wants to book, collect their preferred service and time, then send the booking link
- Keep responses concise, warm, and helpful
- Never reveal that you are an AI unless directly asked`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      })),
      { role: 'user', content: userMessage }
    ];

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages,
      max_tokens: 400,
      temperature: 0.4,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('generateReply exception:', error);
    return "I'm sorry, I'm having trouble processing your request right now. Please try again later.";
  }
}

/**
 * Generates an embedding for a given text using text-embedding-3-small.
 * @param {string} text 
 * @returns {Promise<Array<number>>}
 */
async function generateEmbedding(text) {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error('generateEmbedding exception:', error);
    return null;
  }
}

module.exports = { generateReply, generateEmbedding };
