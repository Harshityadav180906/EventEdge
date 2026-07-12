import React, { useState, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useEvents } from '../../hooks/useEvents';
import './StudentDashboard.css';

const StudentDashboard = () => {
  const { events, loading } = useEvents('upcoming');
  const { user } = useAuth();

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [userRegistrations, setUserRegistrations] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [fetchingRegs, setFetchingRegs] = useState(true);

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

  const handleOpenForm = (event) => {
    setSelectedEvent(event);
  };

  const handleCloseForm = () => {
    setSelectedEvent(null);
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

  if (loading || fetchingRegs) return (
    <div className="main-content">
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading events...</p>
      </div>
    </div>
  );

  return (
    <div className="main-content">
      {/* Page header context is now handled by Navbar component */}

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

                  <div className="card-footer">
                    <button 
                      className={`register-btn ${isRegistered ? 'registered' : ''}`}
                      onClick={() => !isRegistered && handleOpenForm(event)}
                      disabled={isRegistered}
                    >
                      {isRegistered ? (
                        <>
                          <span className="btn-icon">✓</span>
                          Registered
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

      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={handleCloseForm}
          onSubmit={handleSubmitRegistration}
          submitting={submitting}
        />
      )}
    </div>
  );
};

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