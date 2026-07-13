import React, { useState, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useEvents } from '../../hooks/useEvents';
import './StudentDashboard.css';

const StudentDashboard = () => {
  const { events, loading } = useEvents('upcoming');
  const { user } = useAuth();

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedEventDetails, setSelectedEventDetails] = useState(null);
  const [userRegistrations, setUserRegistrations] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [fetchingRegs, setFetchingRegs] = useState(true);
  const [eventCapacities, setEventCapacities] = useState({});
  const [now, setNow] = useState(new Date());
  const [fullPosterUrl, setFullPosterUrl] = useState(null);

  // Update countdown every second
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;

    const fetchRegistrations = async () => {
      setFetchingRegs(true);
      const { data } = await supabase
        .from('registrations')
        .select('event_id, status')
        .eq('student_id', user.id);

      if (data) {
        setUserRegistrations(new Set(data.map(r => r.event_id)));
      }
      setFetchingRegs(false);
    };

    fetchRegistrations();
  }, [user]);

  // Fetch event capacities
  useEffect(() => {
    const fetchCapacities = async () => {
      if (!events.length) return;

      const eventIds = events.map(e => e.id);
      const { data: regCounts } = await supabase
        .from('registrations')
        .select('event_id, status')
        .in('event_id', eventIds)
        .in('status', ['pending', 'approved']);

      const counts = {};
      regCounts?.forEach(r => {
        counts[r.event_id] = (counts[r.event_id] || 0) + 1;
      });

      const capacityMap = {};
      events.forEach(event => {
        const registered = counts[event.id] || 0;
        const maxCapacity = event.max_capacity || event.capacity || 0;
        capacityMap[event.id] = {
          registered,
          maxCapacity,
          remaining: maxCapacity > 0 ? maxCapacity - registered : null,
          percentage: maxCapacity > 0 ? Math.round((registered / maxCapacity) * 100) : 0
        };
      });
      setEventCapacities(capacityMap);
    };

    fetchCapacities();
  }, [events]);

  const handleOpenForm = (event) => {
    setSelectedEvent(event);
  };

  const handleCloseForm = () => {
    setSelectedEvent(null);
  };

  const handleOpenDetails = async (event) => {
    setSelectedEventDetails({ ...event, loading: true });

    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        event_schedules(*),
        event_speakers(*),
        event_rules(*),
        event_prerequisites(*)
      `)
      .eq('id', event.id)
      .single();

    if (error) {
      console.error('Error fetching event details:', error);
      setSelectedEventDetails({ ...event, loading: false, error: true });
    } else {
      setSelectedEventDetails({ ...data, loading: false });
    }
  };

  const handleCloseDetails = () => {
    setSelectedEventDetails(null);
    setFullPosterUrl(null);
  };

  const handleDownloadPoster = (url, title) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}_poster.jpg`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSubmitRegistration = async (formData) => {
    if (!selectedEvent || !user) return;

    setSubmitting(true);

    const { error } = await supabase
      .from('registrations')
      .insert([{
        event_id: selectedEvent.id,
        student_id: user.id,
        full_name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        department: formData.department,
        year_of_study: formData.yearOfStudy,
        reason: formData.reason,
        status: 'pending'
      }]);

    setSubmitting(false);

    if (error) {
      if (error.code === '23505') {
        alert("You have already registered for this event!");
      } else {
        alert("Registration failed: " + error.message);
      }
      return false;
    } else {
      setUserRegistrations(prev => new Set(prev).add(selectedEvent.id));
      setSelectedEvent(null);
      alert("Registration submitted successfully! Pending approval.");
      return true;
    }
  };

  // Countdown timer component
  const RegistrationCountdown = ({ deadline }) => {
    if (!deadline) return null;

    const diff = new Date(deadline) - now;
    if (diff <= 0) return <span className="countdown-expired">Registration closed</span>;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const isUrgent = diff < 24 * 60 * 60 * 1000;

    return (
      <div className={`countdown-timer ${isUrgent ? 'urgent' : ''}`}>
        <span className="countdown-label">⏰ Registration closes in:</span>
        <div className="countdown-digits">
          {days > 0 && <span className="countdown-unit"><strong>{days}</strong>d</span>}
          <span className="countdown-unit"><strong>{String(hours).padStart(2, '0')}</strong>h</span>
          <span className="countdown-unit"><strong>{String(minutes).padStart(2, '0')}</strong>m</span>
          <span className="countdown-unit"><strong>{String(seconds).padStart(2, '0')}</strong>s</span>
        </div>
      </div>
    );
  };

  // Capacity indicator component
  const CapacityIndicator = ({ eventId }) => {
    const cap = eventCapacities[eventId];
    if (!cap || cap.maxCapacity === 0) return null;

    const isFull = cap.remaining <= 0;
    const isLow = cap.remaining !== null && cap.remaining <= 5;

    return (
      <div className={`capacity-indicator ${isFull ? 'full' : ''} ${isLow ? 'low' : ''}`}>
        <div className="capacity-bar-bg">
          <div 
            className="capacity-bar-fill" 
            style={{ width: `${Math.min(cap.percentage, 100)}%` }}
          />
        </div>
        <span className="capacity-text">
          {isFull ? (
            '🔴 Full'
          ) : (
            <>🪑 {cap.remaining} seats remaining <small>({cap.registered}/{cap.maxCapacity})</small></>
          )}
        </span>
      </div>
    );
  };

  if (loading || fetchingRegs) return (
    <div className="student-dashboard">
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading events...</p>
      </div>
    </div>
  );

  return (
    <div className="student-dashboard">
      <div className="dashboard-stats">
        <div className="stat-card">
          <span className="stat-icon">📅</span>
          <div className="stat-info">
            <span className="stat-value">{events.length}</span>
            <span className="stat-label">Upcoming Events</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">✅</span>
          <div className="stat-info">
            <span className="stat-value">{userRegistrations.size}</span>
            <span className="stat-label">My Registrations</span>
          </div>
        </div>
      </div>

      <div className="event-list">
        {events.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🎉</span>
            <h3>No upcoming events</h3>
            <p>Check back later for new events!</p>
          </div>
        ) : (
          events.map((event) => {
            const isRegistered = userRegistrations.has(event.id);
            const cap = eventCapacities[event.id];
            const isFull = cap && cap.maxCapacity > 0 && cap.remaining <= 0;

            return (
              <div key={event.id} className="card">
                {event.poster_url && (
                  <div className="card-poster">
                    <img src={event.poster_url} alt={event.title} />
                    {isRegistered && <span className="registered-badge">Registered</span>}
                  </div>
                )}

                <div className="card-content">
                  <div className="card-meta">
                    <span className="card-date">
                      📅 {new Date(event.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    <span className="card-location">📍 {event.venue || 'TBA'}</span>
                  </div>

                  <h3>{event.title}</h3>

                  {event.description && event.description !== 'NA' && (
                    <p className="card-description">{event.description}</p>
                  )}

                  <div className="card-extras">
                    <CapacityIndicator eventId={event.id} />
                    <RegistrationCountdown deadline={event.registration_deadline} />
                  </div>

                  <div className="card-footer">
                    <button 
                      className="details-btn"
                      onClick={() => handleOpenDetails(event)}
                    >
                      <span className="btn-icon">ℹ️</span>
                      View Details
                    </button>
                    <button 
                      className={`register-btn ${isRegistered ? 'registered' : ''}`}
                      onClick={() => !isRegistered && handleOpenForm(event)}
                      disabled={isRegistered || isFull}
                    >
                      {isRegistered ? (
                        <>
                          <span className="btn-icon">✓</span>
                          Registered
                        </>
                      ) : isFull ? (
                        <>
                          <span className="btn-icon">🔒</span>
                          Full
                        </>
                      ) : (
                        <>
                          <span className="btn-icon">📝</span>
                          Register Now
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={handleCloseForm}
          onSubmit={handleSubmitRegistration}
          submitting={submitting}
        />
      )}

      {/* Event Details Modal */}
      {selectedEventDetails && (
        <EventDetailsModal
          event={selectedEventDetails}
          onClose={handleCloseDetails}
          onRegister={handleOpenForm}
          userRegistrations={userRegistrations}
          eventCapacities={eventCapacities}
          onViewFullPoster={setFullPosterUrl}
          onDownloadPoster={handleDownloadPoster}
        />
      )}

      {/* Full Poster Overlay */}
      {fullPosterUrl && (
        <div className="poster-full-overlay" onClick={() => setFullPosterUrl(null)}>
          <div className="poster-full-container" onClick={e => e.stopPropagation()}>
            <button className="poster-full-close" onClick={() => setFullPosterUrl(null)}>✕</button>
            <img src={fullPosterUrl} alt="Full poster" />
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Event Details Modal ───────────────────────────────────────────────────
const EventDetailsModal = ({ event, onClose, onRegister, userRegistrations, eventCapacities, onViewFullPoster, onDownloadPoster }) => {
  const isRegistered = userRegistrations.has(event.id);
  const cap = eventCapacities[event.id];
  const isFull = cap && cap.maxCapacity > 0 && cap.remaining <= 0;

  const schedules = event.event_schedules || [];
  const speakers = event.event_speakers || [];
  const rules = event.event_rules || [];
  const prerequisites = event.event_prerequisites || [];

  const hasSchedules = schedules.length > 0;
  const hasSpeakers = speakers.length > 0;
  const hasRules = rules.length > 0;
  const hasPrerequisites = prerequisites.length > 0;
  const hasAdditionalInfo = event.additional_info && event.additional_info.trim().length > 0;
  const hasDuration = event.duration && event.duration.trim().length > 0;
  const hasPrize = event.prize && event.prize.trim().length > 0;
  const hasTeam = event.team && event.team.trim().length > 0;
  const hasPoster = event.poster_url && event.poster_url.length > 0;

  const formatDeadline = (deadline) => {
    if (!deadline) return 'No deadline set';
    const date = new Date(deadline);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatEventDate = (date) => {
    if (!date) return 'TBA';
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (event.loading) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content details-modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div>
              <h2>{event.title}</h2>
              <p className="modal-subtitle">Loading details...</p>
            </div>
            <button className="close-btn" onClick={onClose} aria-label="Close modal">×</button>
          </div>
          <div className="details-body details-loading">
            <div className="spinner"></div>
            <p>Loading event details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content details-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{event.title}</h2>
            <p className="modal-subtitle">Event Details</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close modal">×</button>
        </div>

        <div className="details-body">
          {/* Poster with View/Download */}
          {hasPoster && (
            <div className="details-poster-section">
              <div className="details-poster" onClick={() => onViewFullPoster(event.poster_url)}>
                <img src={event.poster_url} alt={event.title} />
                <div className="poster-hover-overlay">
                  <span>🔍 Click to view full size</span>
                </div>
              </div>
              <div className="poster-actions">
                <button 
                  className="poster-action-btn view-btn" 
                  onClick={() => onViewFullPoster(event.poster_url)}
                >
                  <span>🔍</span> View Full Size
                </button>
                <button 
                  className="poster-action-btn download-btn" 
                  onClick={() => onDownloadPoster(event.poster_url, event.title)}
                >
                  <span>⬇️</span> Download Poster
                </button>
              </div>
            </div>
          )}

          {/* Quick Info Bar */}
          <div className="details-quick-info">
            <div className="quick-info-item">
              <span className="quick-info-icon">📅</span>
              <div>
                <strong>Date</strong>
                <span>{formatEventDate(event.date)}</span>
              </div>
            </div>
            <div className="quick-info-item">
              <span className="quick-info-icon">📍</span>
              <div>
                <strong>Venue</strong>
                <span>{event.venue || 'TBA'}</span>
              </div>
            </div>
            {hasDuration && (
              <div className="quick-info-item">
                <span className="quick-info-icon">⏱️</span>
                <div>
                  <strong>Duration</strong>
                  <span>{event.duration}</span>
                </div>
              </div>
            )}
            {event.max_capacity > 0 && (
              <div className="quick-info-item">
                <span className="quick-info-icon">🪑</span>
                <div>
                  <strong>Capacity</strong>
                  <span>{event.max_capacity} seats</span>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          {event.description && event.description !== 'NA' && (
            <div className="details-section">
              <h4>📝 About This Event</h4>
              <p className="details-description">{event.description}</p>
            </div>
          )}

          {/* Prize & Team */}
          {(hasPrize || hasTeam) && (
            <div className="details-section">
              <h4>🏆 Event Info</h4>
              <div className="details-info-grid">
                {hasPrize && (
                  <div className="info-grid-item">
                    <span className="info-grid-icon">🏆</span>
                    <div>
                      <strong>Prize Pool</strong>
                      <span>{event.prize}</span>
                    </div>
                  </div>
                )}
                {hasTeam && (
                  <div className="info-grid-item">
                    <span className="info-grid-icon">👥</span>
                    <div>
                      <strong>Team Size</strong>
                      <span>{event.team}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Registration Deadline */}
          {event.registration_deadline && (
            <div className="details-section">
              <h4>⏰ Registration Deadline</h4>
              <div className="deadline-box">
                <span className="deadline-icon">📅</span>
                <span className="deadline-text">{formatDeadline(event.registration_deadline)}</span>
              </div>
            </div>
          )}

          {/* Schedule */}
          {hasSchedules && (
            <div className="details-section">
              <h4>📋 Event Schedule</h4>
              <div className="schedule-timeline">
                {schedules.map((s, i) => (
                  <div key={i} className="schedule-item">
                    <div className="schedule-dot"></div>
                    <div className="schedule-content">
                      <span className="schedule-time">{s.time || 'TBA'}</span>
                      <span className="schedule-activity">{s.activity}</span>
                      {s.description && <span className="schedule-desc">{s.description}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Speakers */}
          {hasSpeakers && (
            <div className="details-section">
              <h4>🎤 Speakers & Guests</h4>
              <div className="speakers-grid details-speakers">
                {speakers.map((speaker, i) => (
                  <div key={i} className="speaker-card details-speaker-card">
                    {speaker.photo_url ? (
                      <img src={speaker.photo_url} alt={speaker.name} className="speaker-photo" />
                    ) : (
                      <div className="speaker-photo-placeholder">
                        {(speaker.name || '?').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="speaker-info">
                      <strong>{speaker.name}</strong>
                      {speaker.role && <span className="speaker-role">{speaker.role}</span>}
                      {speaker.bio && <p className="speaker-bio">{speaker.bio}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prerequisites */}
          {hasPrerequisites && (
            <div className="details-section">
              <h4>✅ Prerequisites</h4>
              <ul className="details-list prereq-list">
                {prerequisites.map((p, i) => (
                  <li key={i}>
                    <span className="list-check">✓</span>
                    <span>{p.prerequisite_text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Rules */}
          {hasRules && (
            <div className="details-section">
              <h4>📜 Rules & Guidelines</h4>
              <ul className="details-list rules-list">
                {rules.map((r, i) => (
                  <li key={i}>
                    <span className="list-bullet">•</span>
                    <span>{r.rule_text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Additional Information */}
          {hasAdditionalInfo && (
            <div className="details-section">
              <h4>ℹ️ Additional Information</h4>
              <div className="additional-info-box">
                <p>{event.additional_info}</p>
              </div>
            </div>
          )}

          {/* No Details Fallback */}
          {!hasSchedules && !hasSpeakers && !hasRules && !hasPrerequisites && !hasAdditionalInfo && !hasPrize && !hasTeam && !hasDuration && (
            <div className="details-section details-empty">
              <span className="empty-icon">📭</span>
              <p>No additional details available for this event.</p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <div className="modal-footer-info">
            {event.max_capacity > 0 && cap && (
              <span className="footer-capacity">
                {cap.remaining > 0 ? `🪑 ${cap.remaining} seats remaining` : '🔴 Event Full'}
              </span>
            )}
          </div>
          <div className="modal-actions">
            <button className="btn-secondary" onClick={onClose}>
              Close
            </button>
            {!isRegistered && !isFull && (
              <button className="btn-primary" onClick={() => { onClose(); onRegister(event); }}>
                <span className="btn-icon">📝</span>
                Register Now
              </button>
            )}
            {isRegistered && (
              <button className="btn-primary registered" disabled>
                <span className="btn-icon">✓</span>
                Already Registered
              </button>
            )}
            {isFull && !isRegistered && (
              <button className="btn-primary full" disabled>
                <span className="btn-icon">🔒</span>
                Event Full
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Registration Modal ────────────────────────────────────────────────────
const RegistrationModal = ({ event, onClose, onSubmit, submitting }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: '',
    yearOfStudy: '',
    reason: ''
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.department.trim()) newErrors.department = 'Department is required';
    if (!formData.yearOfStudy) newErrors.yearOfStudy = 'Year of study is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit(formData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Register for Event</h2>
            <p className="modal-subtitle">{event.title}</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close modal">×</button>
        </div>

        <form onSubmit={handleSubmit} className="registration-form">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name <span className="required">*</span></label>
              <input 
                type="text" 
                name="fullName" 
                value={formData.fullName} 
                onChange={handleChange}
                placeholder="Enter your full name" 
                className={errors.fullName ? 'error' : ''}
              />
              {errors.fullName && <span className="error-msg">{errors.fullName}</span>}
            </div>

            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input 
                type="email" 
                name="email" 
                value={formData.email} 
                onChange={handleChange}
                placeholder="your.email@example.com" 
                className={errors.email ? 'error' : ''}
              />
              {errors.email && <span className="error-msg">{errors.email}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Phone Number</label>
              <input 
                type="tel" 
                name="phone" 
                value={formData.phone} 
                onChange={handleChange}
                placeholder="+91 98765 43210" 
              />
            </div>

            <div className="form-group">
              <label>Department <span className="required">*</span></label>
              <input 
                type="text" 
                name="department" 
                value={formData.department} 
                onChange={handleChange}
                placeholder="e.g. Computer Science" 
                className={errors.department ? 'error' : ''}
              />
              {errors.department && <span className="error-msg">{errors.department}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Year of Study <span className="required">*</span></label>
            <select 
              name="yearOfStudy" 
              value={formData.yearOfStudy} 
              onChange={handleChange}
              className={errors.yearOfStudy ? 'error' : ''}
            >
              <option value="">Select your year...</option>
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
              <option value="5+">5th Year+</option>
              <option value="graduate">Graduate</option>
            </select>
            {errors.yearOfStudy && <span className="error-msg">{errors.yearOfStudy}</span>}
          </div>

          <div className="form-group">
            <label>Why do you want to attend?</label>
            <textarea 
              name="reason" 
              value={formData.reason} 
              onChange={handleChange} 
              rows={3}
              placeholder="Briefly explain your interest in this event..."
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="btn-spinner"></span>
                  Submitting...
                </>
              ) : (
                'Submit Registration'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentDashboard;