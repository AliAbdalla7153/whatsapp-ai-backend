const { supabase } = require('../db/supabase');
const { generateEmbedding } = require('./openai');

/**
 * Retrieves the 3 most relevant FAQ chunks for a given query.
 * @param {string} clientId - The client's UUID.
 * @param {string} query - The customer's message.
 * @returns {Promise<Array>}
 */
async function getRelevantFAQ(clientId, query) {
  try {
    const embedding = await generateEmbedding(query);
    if (!embedding) return [];

    // Call the RPC function defined in schema.sql
    const { data, error } = await supabase.rpc('match_knowledge_base', {
      query_embedding: embedding,
      match_threshold: 0.75,
      match_count: 3,
      p_client_id: clientId,
    });

    if (error) {
      console.error('getRelevantFAQ error:', error.message);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('getRelevantFAQ exception:', error);
    return [];
  }
}

module.exports = { getRelevantFAQ };
