const { supabase } = require('../db/supabase');

/**
 * Fetches client configuration from Supabase by phone_number_id.
 * @param {string} phoneNumberId - The Meta phone number ID.
 * @returns {Promise<Object|null>}
 */
async function getClientConfig(phoneNumberId) {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('phone_number_id', phoneNumberId)
      .single();

    if (error) {
      console.error('getClientConfig error:', error.message);
      return null;
    }

    return data;
  } catch (error) {
    console.error('getClientConfig exception:', error);
    return null;
  }
}

module.exports = { getClientConfig };
