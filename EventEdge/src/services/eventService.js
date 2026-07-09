import { supabase } from '../config/supabaseClient';

export const eventService = {
  // Fetch all events
  getAll: async () => {
    const { data, error } = await supabase.from('events').select('*');
    if (error) throw error;
    return data;
  },

  // Create new event
  create: async (eventData) => {
    const { data, error } = await supabase.from('events').insert([eventData]);
    if (error) throw error;
    return data;
  },

  // Delete an event
  delete: async (eventId) => {
    const { error } = await supabase.from('events').delete().eq('id', eventId);
    if (error) throw error;
  },

  // Get registrations for a specific event (useful for Coordinators)
  getRegistrants: async (eventId) => {
    const { data, error } = await supabase
      .from('registrations')
      .select('profiles(name, email)')
      .eq('event_id', eventId);
    if (error) throw error;
    return data;
  }
};