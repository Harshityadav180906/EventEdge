import React, { useState, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import './MyEvents.css';

const MyEvents = () => {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchMyEvents = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('registrations')
        .select(`
          id,
          status,
          created_at,
          event:events(id, title, date, venue, poster_url, description)
        `)
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });

      if (data) {
        setRegistrations(data);
      }
      setLoading(false);
    };

    fetchMyEvents();
  }, [user]);

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: '#fef3c7', color: '#d97706', label: '⏳ Pending' },
      approved: { bg: '#d1fae5', color: '#059669', label: '✅ Approved' },
      rejected: { bg: '#fee2e2', color: '#dc2626', label: '❌ Rejected' },
    };
    const style = styles[status] || styles.pending;
    return (
      <span className="status-badge" style={{ background: style.bg, color: style.color }}>
        {style.label}
      </span>
    );
  };

  if (loading) return (
    <div className="main-content">
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading your events...</p>
      </div>
    </div>
  );

  return (
    <div className="main-content">
      {registrations.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📭</span>
          <h3>No registrations yet</h3>
          <p>Browse the dashboard to find and register for events!</p>
          <a href="/dashboard" className="btn-primary empty-cta">Explore Events</a>
        </div>
      ) : (
        <div className="my-events-list">
          {registrations.map((reg) => (
            <div key={reg.id} className="my-event-card">
              {reg.event?.poster_url && (
                <div className="my-event-poster">
                  <img src={reg.event.poster_url} alt={reg.event.title} />
                </div>
              )}
              <div className="my-event-content">
                <div className="my-event-header">
                  <h3>{reg.event?.title || 'Untitled Event'}</h3>
                  {getStatusBadge(reg.status)}
                </div>
                <div className="my-event-meta">
                  <span>📅 {reg.event?.date ? new Date(reg.event.date).toLocaleDateString('en-US', {
                    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
                  }) : 'TBA'}</span>
                  <span>📍 {reg.event?.venue || 'TBA'}</span>
                </div>
                <p className="my-event-description">
                  {reg.event?.description && reg.event.description !== 'NA'
                    ? reg.event.description
                    : 'No description available.'}
                </p>
                <div className="my-event-footer">
                  <span className="registration-date">
                    Registered on {new Date(reg.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyEvents;