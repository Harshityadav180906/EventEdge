import { supabase } from '../config/supabaseClient';

export const authService = {
  // Sign up a new user
  signUp: async (email, password, role) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { role } } // Storing role in metadata
    });
    if (error) throw error;
    return data;
  },

  // Get current user profile information
  getCurrentProfile: async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data;
  }
};