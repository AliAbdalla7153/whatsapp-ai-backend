const { supabase } = require('../db/supabase');

async function getClientConfig(phoneNumberId) {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('phone_number_id', phoneNumberId)
      .maybeSingle();

    if (error) {
      console.error('getClientConfig error:', error.message);
      return null;
    }

    if (!data) {
      console.error('Client not found for phone_number_id:', phoneNumberId);
      return null;
    }

    return data;
  } catch (error) {
    console.error('getClientConfig exception:', error);
    return null;
  }
}

module.exports = { getClientConfig };