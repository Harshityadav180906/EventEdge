import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import './CoordinatorDashboard.css';

const Field = ({ label, children }) => (
  <div className="field">
    <label className="field-label">{label}</label>
    {children}
  </div>
);

const Input = (props) => <input className="field-input" {...props} />;
const Select = ({ children, ...props }) => (
  <select className="field-input" {...props}>{children}</select>
);
const Textarea = (props) => <textarea className="field-input field-textarea" {...props} />;

function PosterUploader({ onChange }) {
  const ref = useRef();
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);

  const process = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    onChange(file);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <div
      className={`poster-drop ${dragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
      onClick={() => ref.current.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); process(e.dataTransfer.files[0]); }}
    >
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => process(e.target.files[0])} />
      {preview ? (
        <>
          <img src={preview} alt="Poster preview" className="poster-preview-img" />
          <div className="poster-overlay"><span>🖼 Change Poster</span></div>
        </>
      ) : (
        <div className="poster-placeholder">
          <span className="poster-icon">📁</span>
          <span className="poster-text">Drop poster here or <u>browse</u></span>
          <span className="poster-hint">PNG, JPG, WEBP · max 5 MB</span>
        </div>
      )}
    </div>
  );
}

/* ─── Dynamic List Input ─────────────────────────────────────────────────── */
function DynamicListInput({ items, onChange, placeholder, labelKey = 'value' }) {
  const addItem = () => onChange([...items, { [labelKey]: '' }]);
  const removeItem = (idx) => onChange(items.filter((_, i) => i !== idx));
  const updateItem = (idx, val) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [labelKey]: val };
    onChange(updated);
  };

  return (
    <div className="dynamic-list">
      {items.map((item, idx) => (
        <div key={idx} className="dynamic-row">
          <input
            className="field-input"
            value={item[labelKey] || ''}
            onChange={(e) => updateItem(idx, e.target.value)}
            placeholder={placeholder}
          />
          <button type="button" className="btn-icon" onClick={() => removeItem(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="btn-add-row" onClick={addItem}>
        + Add {placeholder}
      </button>
    </div>
  );
}

/* ─── Schedule Input ─────────────────────────────────────────────────────── */
function ScheduleInput({ schedules, onChange }) {
  const addSchedule = () => onChange([...schedules, { time: '', activity: '', description: '' }]);
  const removeSchedule = (idx) => onChange(schedules.filter((_, i) => i !== idx));
  const updateSchedule = (idx, field, val) => {
    const updated = [...schedules];
    updated[idx] = { ...updated[idx], [field]: val };
    onChange(updated);
  };

  return (
    <div className="schedule-list">
      {schedules.map((s, idx) => (
        <div key={idx} className="schedule-row">
          <input
            className="field-input"
            style={{ width: '90px', flexShrink: 0 }}
            value={s.time || ''}
            onChange={(e) => updateSchedule(idx, 'time', e.target.value)}
            placeholder="10:00 AM"
          />
          <input
            className="field-input"
            value={s.activity || ''}
            onChange={(e) => updateSchedule(idx, 'activity', e.target.value)}
            placeholder="Opening Ceremony"
          />
          <input
            className="field-input"
            value={s.description || ''}
            onChange={(e) => updateSchedule(idx, 'description', e.target.value)}
            placeholder="Brief description..."
          />
          <button type="button" className="btn-icon" onClick={() => removeSchedule(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="btn-add-row" onClick={addSchedule}>
        + Add Schedule Item
      </button>
    </div>
  );
}

/* ─── Speaker Input ──────────────────────────────────────────────────────── */
function SpeakerInput({ speakers, onChange }) {
  const addSpeaker = () => onChange([...speakers, { name: '', role: '', bio: '', photo_url: '' }]);
  const removeSpeaker = (idx) => onChange(speakers.filter((_, i) => i !== idx));
  const updateSpeaker = (idx, field, val) => {
    const updated = [...speakers];
    updated[idx] = { ...updated[idx], [field]: val };
    onChange(updated);
  };

  return (
    <div className="speaker-list">
      {speakers.map((s, idx) => (
        <div key={idx} className="speaker-row">
          <input
            className="field-input"
            value={s.name || ''}
            onChange={(e) => updateSpeaker(idx, 'name', e.target.value)}
            placeholder="Speaker Name"
          />
          <input
            className="field-input"
            value={s.role || ''}
            onChange={(e) => updateSpeaker(idx, 'role', e.target.value)}
            placeholder="Role / Title"
          />
          <input
            className="field-input"
            value={s.photo_url || ''}
            onChange={(e) => updateSpeaker(idx, 'photo_url', e.target.value)}
            placeholder="Photo URL (optional)"
          />
          <textarea
            className="field-input field-textarea"
            rows={2}
            value={s.bio || ''}
            onChange={(e) => updateSpeaker(idx, 'bio', e.target.value)}
            placeholder="Short bio..."
          />
          <button type="button" className="btn-icon" onClick={() => removeSpeaker(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="btn-add-row" onClick={addSpeaker}>
        + Add Speaker
      </button>
    </div>
  );
}

/* ─── Event Form ─────────────────────────────────────────────────────────── */
function EventForm({ onSuccess }) {
  const { user } = useAuth();
  const blank = {
    title: '', category: 'tech', date: '', venue: '', prize: '', team: '',
    description: '', max_capacity: '', registration_deadline: '', duration: '',
    additional_info: '',
    schedules: [], speakers: [], rules: [], prerequisites: []
  };
  const [form, setForm] = useState(blank);
  const [poster, setPoster] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('basic');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.date || !form.category) {
      setError('Title, Category and Date are required.');
      return;
    }
    setError('');
    setSaving(true);

    try {
      let poster_url = null;
      if (poster) {
        const ext = poster.name.split('.').pop();
        const path = `posters/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('event-posters').upload(path, poster);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from('event-posters').getPublicUrl(path);
        poster_url = urlData.publicUrl;
      }

      const { schedules, speakers, rules, prerequisites, ...eventFields } = form;
      const eventData = {
        ...eventFields,
        poster_url,
        coordinator_id: user.id,
        max_capacity: form.max_capacity ? parseInt(form.max_capacity) : null,
        registration_deadline: form.registration_deadline ? new Date(form.registration_deadline).toISOString() : null,
      };

      const { data: insertData, error: insErr } = await supabase.from('events').insert([eventData]).select();
      if (insErr) throw insErr;

      const eventId = insertData[0].id;

      // Save related data
      if (schedules.length > 0) {
        await supabase.from('event_schedules').insert(
          schedules.filter(s => s.time || s.activity).map(s => ({ event_id: eventId, time: s.time, activity: s.activity, description: s.description }))
        );
      }
      if (speakers.length > 0) {
        await supabase.from('event_speakers').insert(
          speakers.filter(s => s.name).map(s => ({ event_id: eventId, name: s.name, role: s.role, bio: s.bio, photo_url: s.photo_url }))
        );
      }
      if (rules.length > 0) {
        await supabase.from('event_rules').insert(
          rules.filter(r => r.rule_text).map(r => ({ event_id: eventId, rule_text: r.rule_text }))
        );
      }
      if (prerequisites.length > 0) {
        await supabase.from('event_prerequisites').insert(
          prerequisites.filter(p => p.prerequisite_text).map(p => ({ event_id: eventId, prerequisite_text: p.prerequisite_text }))
        );
      }

      setForm(blank);
      setPoster(null);
      onSuccess?.('Event published successfully!');
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  const sectionTabs = [
    { key: 'basic', label: '📝 Basic Info' },
    { key: 'details', label: '📋 Details' },
    { key: 'schedule', label: '📅 Schedule' },
    { key: 'speakers', label: '🎤 Speakers' },
    { key: 'rules', label: '📜 Rules' },
    { key: 'prereq', label: '✅ Prerequisites' },
  ];

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h3 className="form-title">✦ New Event</h3>

      {/* Section Tabs */}
      <div className="form-tabs">
        {sectionTabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            className={`form-tab ${activeSection === tab.key ? 'active' : ''}`}
            onClick={() => setActiveSection(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── BASIC INFO ── */}
      {activeSection === 'basic' && (
        <div className="form-section">
          <Field label="Event Title *">
            <Input placeholder="e.g. Hackathon 2025" value={form.title} onChange={set('title')} required />
          </Field>

          <div className="form-row">
            <Field label="Category *">
              <Select value={form.category} onChange={set('category')}>
                <option value="tech">Tech</option>
                <option value="cultural">Cultural</option>
                <option value="sports">Sports</option>
              </Select>
            </Field>
            <Field label="Date *">
              <Input type="date" value={form.date} onChange={set('date')} required />
            </Field>
          </div>

          <div className="form-row">
            <Field label="Venue">
              <Input placeholder="Main Auditorium" value={form.venue} onChange={set('venue')} />
            </Field>
            <Field label="Duration">
              <Input placeholder="e.g. 3 hours" value={form.duration} onChange={set('duration')} />
            </Field>
          </div>

          <div className="form-row">
            <Field label="Prize Pool">
              <Input placeholder="₹1,00,000" value={form.prize} onChange={set('prize')} />
            </Field>
            <Field label="Team Size">
              <Input placeholder="Team of 2–4" value={form.team} onChange={set('team')} />
            </Field>
          </div>

          <Field label="Description">
            <Textarea rows={3} placeholder="Brief description of the event…" value={form.description} onChange={set('description')} />
          </Field>

          <Field label="Event Poster">
            <PosterUploader onChange={setPoster} />
          </Field>
        </div>
      )}

      {/* ── DETAILS ── */}
      {activeSection === 'details' && (
        <div className="form-section">
          <div className="form-row">
            <Field label="Max Capacity">
              <Input type="number" min="1" placeholder="e.g. 100" value={form.max_capacity} onChange={set('max_capacity')} />
            </Field>
            <Field label="Registration Deadline">
              <Input type="datetime-local" value={form.registration_deadline} onChange={set('registration_deadline')} />
            </Field>
          </div>

          <Field label="Additional Information">
            <Textarea rows={4} placeholder="Any extra details students should know..." value={form.additional_info} onChange={set('additional_info')} />
          </Field>
        </div>
      )}

      {/* ── SCHEDULE ── */}
      {activeSection === 'schedule' && (
        <div className="form-section">
          <Field label="Event Schedule">
            <ScheduleInput
              schedules={form.schedules}
              onChange={(schedules) => setForm(f => ({ ...f, schedules }))}
            />
          </Field>
        </div>
      )}

      {/* ── SPEAKERS ── */}
      {activeSection === 'speakers' && (
        <div className="form-section">
          <Field label="Event Speakers">
            <SpeakerInput
              speakers={form.speakers}
              onChange={(speakers) => setForm(f => ({ ...f, speakers }))}
            />
          </Field>
        </div>
      )}

      {/* ── RULES ── */}
      {activeSection === 'rules' && (
        <div className="form-section">
          <Field label="Rules & Guidelines">
            <DynamicListInput
              items={form.rules.map(r => ({ rule_text: r.rule_text || r }))}
              onChange={(items) => setForm(f => ({ ...f, rules: items.map(i => ({ rule_text: i.rule_text || i.value || i })) }))}
              placeholder="Enter a rule..."
              labelKey="rule_text"
            />
          </Field>
        </div>
      )}

      {/* ── PREREQUISITES ── */}
      {activeSection === 'prereq' && (
        <div className="form-section">
          <Field label="Prerequisites">
            <DynamicListInput
              items={form.prerequisites.map(p => ({ prerequisite_text: p.prerequisite_text || p }))}
              onChange={(items) => setForm(f => ({ ...f, prerequisites: items.map(i => ({ prerequisite_text: i.prerequisite_text || i.value || i })) }))}
              placeholder="Enter a prerequisite..."
              labelKey="prerequisite_text"
            />
          </Field>
        </div>
      )}

      {error && <p className="form-error">⚠ {error}</p>}

      <button className="btn-submit" type="submit" disabled={saving}>
        {saving ? 'Publishing...' : '🚀 Publish Event'}
      </button>
    </form>
  );
}

function CoordinatorRegistrationsView() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchRegistrations();
    const subscription = supabase
      .channel('coord-reg-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => fetchRegistrations())
      .subscribe();
    return () => { supabase.removeChannel(subscription); };
  }, []);

  const fetchRegistrations = async () => {
    setLoading(true);

    const { data: myEvents, error: eventsError } = await supabase
      .from('events')
      .select('id')
      .eq('coordinator_id', user.id);

    if (eventsError) {
      console.error('Error fetching events:', eventsError);
      setLoading(false);
      return;
    }

    const myEventIds = myEvents?.map(e => e.id) || [];

    if (myEventIds.length === 0) {
      setRegistrations([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('registrations')
      .select(`*, events:event_id (title, date, venue), profiles:student_id (email)`)
      .in('event_id', myEventIds)
      .order('created_at', { ascending: false });

    if (error) console.error('Error:', error);
    else setRegistrations(data || []);
    setLoading(false);
  };

  const updateStatus = async (id, newStatus) => {
    const { error } = await supabase.from('registrations').update({ status: newStatus }).eq('id', id);
    if (error) alert('Failed: ' + error.message);
    else setRegistrations(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
  };

  const filtered = filter === 'all' ? registrations : registrations.filter(r => r.status === filter);

  const getBadge = (status) => {
    const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' };
    return <span className={`badge ${map[status]}`}>{status}</span>;
  };

  if (loading) return <div className="loading-state">Loading registrations…</div>;

  return (
    <>
      <div className="filter-bar">
        {[
          ['all', 'All'],
          ['pending', 'Pending'],
          ['approved', 'Approved'],
          ['rejected', 'Rejected']
        ].map(([key, label]) => (
          <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
            {label} {key === 'all' ? `(${registrations.length})` : `(${registrations.filter(r => r.status === key).length})`}
          </button>
        ))}
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Event</th>
              <th>Contact</th>
              <th>Dept</th>
              <th>Year</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Registered</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((reg) => (
              <tr key={reg.id}>
                <td data-label="Student">
                  <strong>{reg.full_name}</strong>
                  <br />
                  <small>{reg.profiles?.email || reg.email}</small>
                </td>
                <td data-label="Event">
                  <strong>{reg.events?.title}</strong>
                  <br />
                  <small>{reg.events?.date && new Date(reg.events.date).toLocaleDateString()}</small>
                </td>
                <td data-label="Contact">
                  {reg.phone || 'N/A'}
                  <br />
                  <small>{reg.email}</small>
                </td>
                <td data-label="Dept">{reg.department}</td>
                <td data-label="Year">{reg.year_of_study}</td>
                <td data-label="Reason" className="reason-cell" title={reg.reason}>{reg.reason || '-'}</td>
                <td data-label="Status">{getBadge(reg.status)}</td>
                <td data-label="Registered">{new Date(reg.created_at).toLocaleDateString()}</td>
                <td data-label="Actions">
                  {reg.status === 'pending' ? (
                    <div className="action-buttons">
                      <button className="btn-approve" onClick={() => updateStatus(reg.id, 'approved')}>✓ Approve</button>
                      <button className="btn-reject" onClick={() => updateStatus(reg.id, 'rejected')}>✕ Reject</button>
                    </div>
                  ) : (
                    <button className="btn-reset" onClick={() => updateStatus(reg.id, 'pending')}>Reset</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="empty-state">No registrations found for your events.</div>}
      </div>
    </>
  );
}

const CoordinatorDashboard = () => {
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventMsg, setEventMsg] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="dashboard-layout">
      {/* Mobile sidebar toggle */}
      <button 
        className="sidebar-toggle" 
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <nav className="sidebar-menu">
          <button className={`menu-item ${!showEventForm ? 'active' : ''}`} onClick={() => { setShowEventForm(false); setSidebarOpen(false); }}>
            📝 Registrations
          </button>
          <button className={`menu-item ${showEventForm ? 'active' : ''}`} onClick={() => { setShowEventForm(true); setEventMsg(''); setSidebarOpen(false); }}>
            🗓 Add Event
          </button>
        </nav>
        <div className="sidebar-footer">Coordinator Panel</div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">
        {showEventForm ? (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Add Event</h1>
                <p className="section-subtitle">Create a new event for students</p>
              </div>
              <button className="btn-action" onClick={() => setShowEventForm(false)}>
                ✕ Cancel
              </button>
            </div>

            {eventMsg && <div className="alert-success">✓ {eventMsg}</div>}

            <EventForm onSuccess={(msg) => { setEventMsg(msg); setShowEventForm(false); }} />
          </>
        ) : (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Student Registrations</h1>
                <p className="section-subtitle">Review applications for your events</p>
              </div>
              <button className="btn-action" onClick={() => setShowEventForm(true)}>
                + Add Event
              </button>
            </div>
            <CoordinatorRegistrationsView />
          </>
        )}
      </main>
    </div>
  );
};

export default CoordinatorDashboard;