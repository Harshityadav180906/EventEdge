import { useState, useEffect } from 'react';
import { supabase } from '../config/supabaseClient';

export const useEvents = (filter = 'all') => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      let query = supabase.from('events').select('*');
      
      // Example filtering logic
      if (filter === 'upcoming') {
        query = query.gte('date', new Date().toISOString());
      } else if (filter === 'past') {
        query = query.lt('date', new Date().toISOString());
      }

      const { data, error } = await query.order('date', { ascending: true });
      
      if (error) console.error("Error fetching events:", error);
      else setEvents(data);
      
      setLoading(false);
    };

    fetchEvents();
  }, [filter]);

  return { events, loading };
};