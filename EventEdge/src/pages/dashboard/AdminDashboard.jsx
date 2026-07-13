import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useEvents } from '../../hooks/useEvents';
import './AdminDashboard.css';

/* ─── Loading Screen ─────────────────────────────────────────────────────── */
function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="admin-loading-screen">
      <div className="admin-loading-content">
        <div className="admin-loading-spinner" />
        <p className="admin-loading-text">{message}</p>
      </div>
    </div>
  );
}

/* ─── Reusable Form Components ───────────────────────────────────────────── */
const Field = ({ label, children, required }) => (
  <div className="admin-field">
    <label className="admin-field-label">
      {label}
      {required && <span className="admin-required"> *</span>}
    </label>
    {children}
  </div>
);

const Input = (props) => <input className="admin-field-input" {...props} />;
const Select = ({ children, ...props }) => (
  <select className="admin-field-input" {...props}>{children}</select>
);
const Textarea = (props) => <textarea className="admin-field-input admin-field-textarea" {...props} />;

/* ─── Poster Uploader ────────────────────────────────────────────────────── */
function PosterUploader({ onChange, existingPosterUrl }) {
  const ref = useRef();
  const [preview, setPreview] = useState(existingPosterUrl || null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (existingPosterUrl) setPreview(existingPosterUrl);
  }, [existingPosterUrl]);

  const process = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    onChange(file);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <div
      className={`admin-poster-drop ${dragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
      onClick={() => ref.current.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); process(e.dataTransfer.files[0]); }}
    >
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => process(e.target.files[0])} />
      {preview ? (
        <>
          <img src={preview} alt="Poster preview" className="admin-poster-preview-img" />
          <div className="admin-poster-overlay"><span>🔄 Change Poster</span></div>
        </>
      ) : (
        <div className="admin-poster-placeholder">
          <span className="admin-poster-icon">🖼️</span>
          <span className="admin-poster-text">Drop poster here or <u>browse</u></span>
          <span className="admin-poster-hint">PNG, JPG, WEBP — max 5 MB</span>
        </div>
      )}
    </div>
  );
}

/* ─── Dynamic List Input (for schedules, speakers, rules, prerequisites) ─── */
function DynamicListInput({ items, onChange, placeholder, labelKey = 'value' }) {
  const addItem = () => onChange([...items, { [labelKey]: '' }]);
  const removeItem = (idx) => onChange(items.filter((_, i) => i !== idx));
  const updateItem = (idx, val) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [labelKey]: val };
    onChange(updated);
  };

  return (
    <div className="admin-dynamic-list">
      {items.map((item, idx) => (
        <div key={idx} className="admin-dynamic-row">
          <input
            className="admin-field-input"
            value={item[labelKey] || ''}
            onChange={(e) => updateItem(idx, e.target.value)}
            placeholder={placeholder}
          />
          <button type="button" className="admin-btn-icon" onClick={() => removeItem(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="admin-btn-add-row" onClick={addItem}>
        + Add {placeholder}
      </button>
    </div>
  );
}

/* ─── Schedule Input (time + activity + description) ─────────────────────── */
function ScheduleInput({ schedules, onChange }) {
  const addSchedule = () => onChange([...schedules, { time: '', activity: '', description: '' }]);
  const removeSchedule = (idx) => onChange(schedules.filter((_, i) => i !== idx));
  const updateSchedule = (idx, field, val) => {
    const updated = [...schedules];
    updated[idx] = { ...updated[idx], [field]: val };
    onChange(updated);
  };

  return (
    <div className="admin-schedule-list">
      {schedules.map((s, idx) => (
        <div key={idx} className="admin-schedule-row">
          <input
            className="admin-field-input"
            style={{ width: '100px', flexShrink: 0 }}
            value={s.time || ''}
            onChange={(e) => updateSchedule(idx, 'time', e.target.value)}
            placeholder="10:00 AM"
          />
          <input
            className="admin-field-input"
            value={s.activity || ''}
            onChange={(e) => updateSchedule(idx, 'activity', e.target.value)}
            placeholder="Opening Ceremony"
          />
          <input
            className="admin-field-input"
            value={s.description || ''}
            onChange={(e) => updateSchedule(idx, 'description', e.target.value)}
            placeholder="Brief description..."
          />
          <button type="button" className="admin-btn-icon" onClick={() => removeSchedule(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="admin-btn-add-row" onClick={addSchedule}>
        + Add Schedule Item
      </button>
    </div>
  );
}

/* ─── Speaker Input (name + role + bio + photo) ──────────────────────────── */
function SpeakerInput({ speakers, onChange }) {
  const addSpeaker = () => onChange([...speakers, { name: '', role: '', bio: '', photo_url: '' }]);
  const removeSpeaker = (idx) => onChange(speakers.filter((_, i) => i !== idx));
  const updateSpeaker = (idx, field, val) => {
    const updated = [...speakers];
    updated[idx] = { ...updated[idx], [field]: val };
    onChange(updated);
  };

  return (
    <div className="admin-speaker-list">
      {speakers.map((s, idx) => (
        <div key={idx} className="admin-speaker-row">
          <input
            className="admin-field-input"
            value={s.name || ''}
            onChange={(e) => updateSpeaker(idx, 'name', e.target.value)}
            placeholder="Speaker Name"
          />
          <input
            className="admin-field-input"
            value={s.role || ''}
            onChange={(e) => updateSpeaker(idx, 'role', e.target.value)}
            placeholder="Role / Title"
          />
          <input
            className="admin-field-input"
            value={s.photo_url || ''}
            onChange={(e) => updateSpeaker(idx, 'photo_url', e.target.value)}
            placeholder="Photo URL (optional)"
          />
          <textarea
            className="admin-field-input admin-field-textarea"
            rows={2}
            value={s.bio || ''}
            onChange={(e) => updateSpeaker(idx, 'bio', e.target.value)}
            placeholder="Short bio..."
          />
          <button type="button" className="admin-btn-icon" onClick={() => removeSpeaker(idx)} title="Remove">
            🗑️
          </button>
        </div>
      ))}
      <button type="button" className="admin-btn-add-row" onClick={addSpeaker}>
        + Add Speaker
      </button>
    </div>
  );
}

/* ─── Event Form ─────────────────────────────────────────────────────────── */
function EventForm({ onSuccess, editingEvent = null, onCancelEdit }) {
  const isEditing = !!editingEvent;
  const blank = {
    title: '', category: 'tech', date: '', venue: '', prize: '', team: '',
    description: '', max_capacity: '', registration_deadline: '', duration: '',
    additional_info: '',
    schedules: [], speakers: [], rules: [], prerequisites: []
  };
  const [form, setForm] = useState(isEditing ? { ...editingEvent, schedules: editingEvent.schedules || [], speakers: editingEvent.speakers || [], rules: editingEvent.rules || [], prerequisites: editingEvent.prerequisites || [] } : blank);
  const [poster, setPoster] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('basic');

  useEffect(() => {
    if (isEditing) {
      setForm({
        ...editingEvent,
        max_capacity: editingEvent.max_capacity || '',
        registration_deadline: editingEvent.registration_deadline ? editingEvent.registration_deadline.split('T')[0] : '',
        duration: editingEvent.duration || '',
        additional_info: editingEvent.additional_info || '',
        schedules: editingEvent.schedules || [],
        speakers: editingEvent.speakers || [],
        rules: editingEvent.rules || [],
        prerequisites: editingEvent.prerequisites || []
      });
      setPoster(null);
      setError('');
    } else {
      setForm(blank);
      setPoster(null);
      setError('');
    }
  }, [editingEvent]);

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
      let poster_url = form.poster_url || null;

      if (poster) {
        const ext = poster.name.split('.').pop();
        const path = `posters/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('event-posters').upload(path, poster);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from('event-posters').getPublicUrl(path);
        poster_url = urlData.publicUrl;
      }

      // Build clean event data
      const { id, created_at, updated_at, schedules, speakers, rules, prerequisites, ...editableFields } = form;
      const eventData = {
        ...editableFields,
        poster_url,
        max_capacity: form.max_capacity ? parseInt(form.max_capacity) : null,
        registration_deadline: form.registration_deadline ? new Date(form.registration_deadline).toISOString() : null,
      };

      let eventId;

      if (isEditing) {
        const { data: updateData, error: updateErr } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', editingEvent.id)
          .select();

        if (updateErr) throw new Error(updateErr.message || 'Failed to update event');
        eventId = editingEvent.id;
        console.log('Update success:', updateData);
      } else {
        const { data: insertData, error: insErr } = await supabase.from('events').insert([eventData]).select();
        if (insErr) throw new Error(insErr.message || 'Failed to create event');
        eventId = insertData[0].id;
      }

      // Save related data (schedules, speakers, rules, prerequisites)
      await saveRelatedData(eventId, schedules, speakers, rules, prerequisites);

      onSuccess?.(isEditing ? 'Event updated successfully!' : 'Event published successfully!');
      setForm(blank);
      setPoster(null);
    } catch (err) {
      console.error('Submit error:', err);
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  const saveRelatedData = async (eventId, schedules, speakers, rules, prerequisites) => {
    // Delete existing related data first (for edit mode)
    await supabase.from('event_schedules').delete().eq('event_id', eventId);
    await supabase.from('event_speakers').delete().eq('event_id', eventId);
    await supabase.from('event_rules').delete().eq('event_id', eventId);
    await supabase.from('event_prerequisites').delete().eq('event_id', eventId);

    // Insert new data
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
    <form className="admin-form-card" onSubmit={handleSubmit}>
      <h3 className="admin-form-title">{isEditing ? '✏️ Edit Event' : '➕ New Event'}</h3>

      {/* Section Tabs */}
      <div className="admin-form-tabs">
        {sectionTabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            className={`admin-form-tab ${activeSection === tab.key ? 'active' : ''}`}
            onClick={() => setActiveSection(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── BASIC INFO ── */}
      {activeSection === 'basic' && (
        <div className="admin-form-section">
          <Field label="Event Title" required>
            <Input placeholder="e.g. Hackathon 2025" value={form.title} onChange={set('title')} required />
          </Field>

          <div className="admin-form-row">
            <Field label="Category" required>
              <Select value={form.category} onChange={set('category')}>
                <option value="tech">💻 Tech</option>
                <option value="cultural">🎭 Cultural</option>
                <option value="sports">🏆 Sports</option>
              </Select>
            </Field>
            <Field label="Date" required>
              <Input type="date" value={form.date} onChange={set('date')} required />
            </Field>
          </div>

          <div className="admin-form-row">
            <Field label="Venue">
              <Input placeholder="Main Auditorium" value={form.venue} onChange={set('venue')} />
            </Field>
            <Field label="Duration">
              <Input placeholder="e.g. 3 hours" value={form.duration} onChange={set('duration')} />
            </Field>
          </div>

          <div className="admin-form-row">
            <Field label="Prize Pool">
              <Input placeholder="₹ 1,00,000" value={form.prize} onChange={set('prize')} />
            </Field>
            <Field label="Team Size">
              <Input placeholder="Team of 2-4" value={form.team} onChange={set('team')} />
            </Field>
          </div>

          <Field label="Description">
            <Textarea rows={3} placeholder="Brief description of the event..." value={form.description} onChange={set('description')} />
          </Field>

          <Field label="Event Poster">
            <PosterUploader onChange={setPoster} existingPosterUrl={form.poster_url} />
          </Field>
        </div>
      )}

      {/* ── DETAILS (Capacity & Deadline) ── */}
      {activeSection === 'details' && (
        <div className="admin-form-section">
          <div className="admin-form-row">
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
        <div className="admin-form-section">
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
        <div className="admin-form-section">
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
        <div className="admin-form-section">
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
        <div className="admin-form-section">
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

      {error && <p className="admin-form-error">⚠️ {error}</p>}

      <div className="admin-form-actions">
        {isEditing && (
          <button type="button" className="admin-btn-cancel" onClick={onCancelEdit} disabled={saving}>
            Cancel
          </button>
        )}
        <button className="admin-btn-submit" type="submit" disabled={saving}>
          {saving ? (isEditing ? '⏳ Updating...' : '⏳ Publishing...') : (isEditing ? '💾 Save Changes' : '🚀 Publish Event')}
        </button>
      </div>
    </form>
  );
}

/* ─── Event Card ─────────────────────────────────────────────────────────── */
function EventCard({ event, onDelete, onEdit, onRefresh }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${event.title}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('events').delete().eq('id', event.id);
      if (error) {
        alert('Failed to delete: ' + error.message);
      } else {
        onDelete?.(event.id);
      }
    } catch (err) {
      alert('Error: ' + (err.message || 'Unknown error'));
    } finally {
      onRefresh?.();
      setDeleting(false);
    }
  };

  const CAT_COLOR = { tech: '#3b82f6', cultural: '#f59e0b', sports: '#10b981' };
  const color = CAT_COLOR[event.category] || '#7c3aed';

  // Capacity info
  const maxCap = event.max_capacity;
  const hasCapacity = maxCap && maxCap > 0;

  return (
    <div className="admin-event-card">
      {event.poster_url ? (
        <img src={event.poster_url} alt={event.title} className="admin-event-poster" />
      ) : (
        <div className="admin-event-poster-placeholder" style={{ background: `${color}15` }}>
          <span style={{ color, fontSize: '2.5rem' }}>🎪</span>
        </div>
      )}
      <div className="admin-event-body">
        <span className="admin-event-badge" style={{ background: `${color}15`, color }}>{event.category}</span>
        <h4 className="admin-event-title">{event.title}</h4>
        <p className="admin-event-meta">
          📅 {event.date && new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          {event.venue && `  •  📍 ${event.venue}`}
        </p>
        {event.prize && <p className="admin-event-prize">🏆 {event.prize}</p>}
        {hasCapacity && (
          <p className="admin-event-capacity">
            🪑 Capacity: {maxCap} seats
            {event.registration_deadline && (
              <span> • ⏰ Deadline: {new Date(event.registration_deadline).toLocaleDateString()}</span>
            )}
          </p>
        )}
      </div>
      <div className="admin-event-foot">
        <button className="admin-btn-sm admin-btn-ghost">👥 Attendees</button>
        <div className="admin-event-actions">
          <button className="admin-btn-sm admin-btn-edit" onClick={() => onEdit?.(event)}>✏️ Edit</button>
          <button className="admin-btn-sm admin-btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? '⏳' : '🗑️ Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── CSV Export Helper ──────────────────────────────────────────────────── */
function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const newline = String.fromCharCode(10);
  const escape = (str) => {
    const s = String(str == null ? '' : str);
    if (s.includes(',') || s.includes('"') || s.includes(newline)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  const csvLines = [headers.map(escape).join(',')];
  for (const row of rows) {
    csvLines.push(headers.map((h) => escape(row[h])).join(','));
  }
  const blob = new Blob([csvLines.join(newline)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ─── Registrations View ─────────────────────────────────────────────────── */
function AdminRegistrationsView() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchRegistrations();
    const subscription = supabase
      .channel('admin-reg-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => fetchRegistrations())
      .subscribe();
    return () => { supabase.removeChannel(subscription); };
  }, []);

  const fetchRegistrations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('registrations')
      .select('*, events:event_id (title, date, venue), profiles:student_id (email)')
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
    const map = { pending: 'admin-badge-pending', approved: 'admin-badge-approved', rejected: 'admin-badge-rejected' };
    return <span className={`admin-badge ${map[status]}`}>{status}</span>;
  };

  const handleExportCSV = () => {
    const exportData = filtered.map((reg) => ({
      'Student Name': reg.full_name,
      'Email': reg.profiles?.email || reg.email,
      'Phone': reg.phone || 'N/A',
      'Department': reg.department,
      'Year': reg.year_of_study,
      'Event': reg.events?.title || 'N/A',
      'Event Date': reg.events?.date ? new Date(reg.events.date).toLocaleDateString() : 'N/A',
      'Venue': reg.events?.venue || 'N/A',
      'Reason': reg.reason || '-',
      'Status': reg.status,
      'Registered': new Date(reg.created_at).toLocaleDateString(),
    }));
    downloadCSV(`registrations_${filter}_${new Date().toISOString().split('T')[0]}.csv`, exportData);
  };

  if (loading) return <LoadingScreen message="Loading registrations..." />;

  return (
    <>
      <div className="admin-filter-bar">
        {[
          ['all', 'All', registrations.length],
          ['pending', 'Pending', registrations.filter(r => r.status === 'pending').length],
          ['approved', 'Approved', registrations.filter(r => r.status === 'approved').length],
          ['rejected', 'Rejected', registrations.filter(r => r.status === 'rejected').length],
        ].map(([key, label, count]) => (
          <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
            {label} <span className="admin-filter-count">({count})</span>
          </button>
        ))}
        <button className="admin-btn-export" onClick={handleExportCSV} disabled={filtered.length === 0}>
          📥 Export CSV
        </button>
      </div>

      <div className="admin-table-wrapper">
        <table className="admin-data-table">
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
                  <br /><small>{reg.profiles?.email || reg.email}</small>
                </td>
                <td data-label="Event">
                  <strong>{reg.events?.title}</strong>
                  <br /><small>{reg.events?.date && new Date(reg.events.date).toLocaleDateString()}</small>
                </td>
                <td data-label="Contact">{reg.phone || 'N/A'}<br /><small>{reg.email}</small></td>
                <td data-label="Dept">{reg.department}</td>
                <td data-label="Year">{reg.year_of_study}</td>
                <td data-label="Reason" className="admin-reason-cell" title={reg.reason}>{reg.reason || '-'}</td>
                <td data-label="Status">{getBadge(reg.status)}</td>
                <td data-label="Registered">{new Date(reg.created_at).toLocaleDateString()}</td>
                <td data-label="Actions">
                  {reg.status === 'pending' ? (
                    <div className="admin-action-buttons">
                      <button className="admin-btn-approve" onClick={() => updateStatus(reg.id, 'approved')}>✅ Approve</button>
                      <button className="admin-btn-reject" onClick={() => updateStatus(reg.id, 'rejected')}>❌ Reject</button>
                    </div>
                  ) : (
                    <button className="admin-btn-reset" onClick={() => updateStatus(reg.id, 'pending')}>↩️ Reset</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="admin-empty-state">📭 No registrations found.</div>}
      </div>
    </>
  );
}

/* ─── Users Management View ──────────────────────────────────────────────── */
function AdminUsersView({ refreshTrigger }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updating, setUpdating] = useState(null);
  const [hasIsActiveColumn, setHasIsActiveColumn] = useState(false);

  useEffect(() => {
    fetchUsers();
    const subscription = supabase
      .channel('admin-users-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchUsers())
      .subscribe();
    return () => { supabase.removeChannel(subscription); };
  }, [refreshTrigger]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let { data, error } = await supabase
        .from('profiles')
        .select('id, email, role, is_active, created_at, full_name')
        .order('created_at', { ascending: false });

      if (error && error.message.includes('is_active')) {
        const { data: data2, error: error2 } = await supabase
          .from('profiles')
          .select('id, email, role, created_at')
          .order('created_at', { ascending: false });
        if (error2) throw error2;
        data = (data2 || []).map(u => ({ ...u, full_name: null, is_active: true }));
        setHasIsActiveColumn(false);
      } else if (error) {
        throw error;
      } else {
        data = (data || []).map(u => ({ ...u, full_name: u.full_name || null, is_active: u.is_active !== false }));
        setHasIsActiveColumn(true);
      }
      setUsers(data || []);
    } catch (err) {
      console.error('Error:', err);
      alert('Failed to load users: ' + err.message);
    }
    setLoading(false);
  };

  const updateRole = async (userId, newRole) => {
    setUpdating(userId);
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    if (error) alert('Failed: ' + error.message);
    else setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    setUpdating(null);
  };

  const toggleActive = async (userId, currentActive) => {
    if (!hasIsActiveColumn) { alert('Add "is_active" column to profiles table first.'); return; }
    setUpdating(userId);
    const newStatus = !currentActive;
    const { error } = await supabase.from('profiles').update({ is_active: newStatus }).eq('id', userId);
    if (error) alert('Failed: ' + error.message);
    else setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: newStatus } : u));
    setUpdating(null);
  };

  const filteredUsers = users
    .filter(u => roleFilter === 'all' || u.role === roleFilter)
    .filter(u => {
      const q = searchQuery.toLowerCase();
      return (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
    });

  const getRoleBadge = (role) => {
    const map = {
      admin: { class: 'admin-badge-admin', label: 'Admin' },
      coordinator: { class: 'admin-badge-coordinator', label: 'Coordinator' },
      student: { class: 'admin-badge-student', label: 'Student' },
    };
    const r = map[role] || { class: 'admin-badge-default', label: role };
    return <span className={`admin-badge ${r.class}`}>{r.label}</span>;
  };

  const handleExportUsersCSV = () => {
    downloadCSV(`users_${roleFilter}_${new Date().toISOString().split('T')[0]}.csv`,
      filteredUsers.map((u) => ({
        'Full Name': u.full_name || 'N/A',
        'Email': u.email || 'N/A',
        'Role': u.role,
        'Status': u.is_active ? 'Active' : 'Deactivated',
        'Created': new Date(u.created_at).toLocaleDateString(),
      })));
  };

  if (loading) return <LoadingScreen message="Loading users..." />;

  return (
    <>
      {!hasIsActiveColumn && (
        <div className="admin-alert-info">
          <strong>ℹ️ Note:</strong> Your profiles table is missing the <code>is_active</code> and <code>full_name</code> columns.
          Run this SQL in Supabase: <code>ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true; ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT;</code>
        </div>
      )}

      <div className="admin-users-toolbar">
        <input type="text" placeholder="🔍 Search by name or email..." value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)} className="admin-search-input" />
        <div className="admin-filter-bar users-filter">
          {[
            ['all', 'All', users.length],
            ['student', 'Students', users.filter(u => u.role === 'student').length],
            ['coordinator', 'Coordinators', users.filter(u => u.role === 'coordinator').length],
            ['admin', 'Admins', users.filter(u => u.role === 'admin').length],
          ].map(([key, label, count]) => (
            <button key={key} className={roleFilter === key ? 'active' : ''} onClick={() => setRoleFilter(key)}>
              {label} <span className="admin-filter-count">({count})</span>
            </button>
          ))}
          <button className="admin-btn-export" onClick={handleExportUsersCSV} disabled={filteredUsers.length === 0}>
            📥 Export CSV
          </button>
        </div>
      </div>

      <div className="admin-table-wrapper">
        <table className="admin-data-table users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id} className={!user.is_active ? 'admin-row-inactive' : ''}>
                <td data-label="User">
                  <div className="admin-user-info">
                    <div className="admin-user-avatar">{(user.full_name || user.email || '?').charAt(0).toUpperCase()}</div>
                    <div className="admin-user-details">
                      <strong>{user.full_name || 'Unnamed User'}</strong>
                      <small>{user.email || 'No email'}</small>
                    </div>
                  </div>
                </td>
                <td data-label="Role">
                  {getRoleBadge(user.role)}
                  <select className="admin-role-select" value={user.role} onChange={(e) => updateRole(user.id, e.target.value)} disabled={updating === user.id}>
                    <option value="student">Student</option>
                    <option value="coordinator">Coordinator</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td data-label="Status">
                  <span className={`admin-status-dot ${user.is_active ? 'active' : 'inactive'}`}>
                    {user.is_active ? '🟢 Active' : '🔴 Deactivated'}
                  </span>
                </td>
                <td data-label="Joined">{new Date(user.created_at).toLocaleDateString()}</td>
                <td data-label="Actions">
                  <button className={`admin-btn-sm ${user.is_active ? 'admin-btn-danger' : 'admin-btn-approve'}`}
                    onClick={() => toggleActive(user.id, user.is_active)} disabled={updating === user.id || !hasIsActiveColumn}>
                    {updating === user.id ? '⏳' : (user.is_active ? 'Deactivate' : 'Activate')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
          <div className="admin-empty-state">{searchQuery ? '🔍 No users match your search.' : '📭 No users found.'}</div>
        )}
      </div>
    </>
  );
}

/* ─── Main Admin Dashboard ───────────────────────────────────────────────── */
const AdminDashboard = () => {
  const [userForm, setUserForm] = useState({ email: '', password: '', role: 'student' });
  const [userMsg, setUserMsg] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventMsg, setEventMsg] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);
  const { events, loading, deleteEvent, refreshEvents } = useEvents('all');
  const [tab, setTab] = useState('events');
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
  const [usersRefresh, setUsersRefresh] = useState(0);

  const setU = (k) => (e) => setUserForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserMsg('');
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userForm.email, password: userForm.password
      });
      if (authError) { setUserMsg('❌ ' + authError.message); setCreatingUser(false); return; }
      if (!authData.user) { setUserMsg('❌ User creation failed'); setCreatingUser(false); return; }

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: authData.user.id, email: userForm.email, role: userForm.role
      }, { onConflict: 'id', ignoreDuplicates: false });

      if (profileError) setUserMsg('⚠️ User created but profile failed: ' + profileError.message);
      else { setUserMsg('✅ User created!'); setUserForm({ email: '', password: '', role: 'student' }); setUsersRefresh(p => p + 1); }
    } catch (err) {
      setUserMsg('❌ ' + (err.message || 'Error'));
    }
    setCreatingUser(false);
  };

  const handleEditEvent = (event) => { setEditingEvent(event); setShowEventForm(true); setEventMsg(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleCancelEdit = () => { setEditingEvent(null); setShowEventForm(false); setEventMsg(''); };
  const handleEventSuccess = (msg) => { setEventMsg(msg); setEditingEvent(null); setShowEventForm(false); refreshEvents?.(); };

  const TAB_CONFIG = {
    events: { icon: '📅', title: 'Events', subtitle: 'Manage all EventEdge events' },
    registrations: { icon: '📝', title: 'Registrations', subtitle: 'Review and manage all event applications' },
    users: { icon: '👥', title: 'Users', subtitle: 'Manage students, coordinators, and admins' },
  };

  return (
    <div className="admin-dashboard">
      {/* Admin Internal Sidebar Toggle */}
      <button className="admin-sidebar-toggle" onClick={() => setAdminSidebarOpen(!adminSidebarOpen)} aria-label="Toggle admin sidebar">
        ☰
      </button>

      {/* Admin Internal Sidebar */}
      <aside className={`admin-sidebar ${adminSidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <span className="admin-sidebar-logo">🛡️ Admin</span>
          <button className="admin-sidebar-close" onClick={() => setAdminSidebarOpen(false)}>✕</button>
        </div>
        <nav className="admin-sidebar-menu">
          {Object.entries(TAB_CONFIG).map(([key, config]) => (
            <button key={key} className={`admin-menu-item ${tab === key ? 'active' : ''}`}
              onClick={() => { setTab(key); setShowEventForm(false); setEditingEvent(null); setAdminSidebarOpen(false); }}>
              <span className="admin-menu-icon">{config.icon}</span>
              <span className="admin-menu-label">{config.title}</span>
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <span>⚡ EventEdge Admin</span>
        </div>
      </aside>

      {adminSidebarOpen && <div className="admin-sidebar-overlay" onClick={() => setAdminSidebarOpen(false)} />}

      {/* Main Content */}
      <main className="admin-main">
        {/* Section Header */}
        <div className="admin-section-header">
          <div>
            <h2 className="admin-section-title">
              <span className="admin-section-icon">{TAB_CONFIG[tab].icon}</span>
              {TAB_CONFIG[tab].title}
            </h2>
            <p className="admin-section-subtitle">{TAB_CONFIG[tab].subtitle}</p>
          </div>
          {tab === 'events' && (
            <button className="admin-btn-action" onClick={() => {
              if (showEventForm && editingEvent) { handleCancelEdit(); }
              else { setShowEventForm(v => !v); setEditingEvent(null); setEventMsg(''); }
            }}>
              {showEventForm ? '❌ Cancel' : '➕ Add Event'}
            </button>
          )}
        </div>

        {/* Event Messages */}
        {eventMsg && <div className={`admin-alert ${eventMsg.startsWith('❌') || eventMsg.startsWith('⚠️') ? 'admin-alert-error' : 'admin-alert-success'}`}>{eventMsg}</div>}

        {/* ─── EVENTS TAB ─── */}
        {tab === 'events' && (
          <>
            {showEventForm && (
              <EventForm onSuccess={handleEventSuccess} editingEvent={editingEvent} onCancelEdit={handleCancelEdit} />
            )}
            {loading ? (
              <LoadingScreen message="Loading events..." />
            ) : (
              <div className="admin-events-grid">
                {events.length === 0 ? (
                  <div className="admin-empty-state large">
                    <span className="admin-empty-icon">🎪</span>
                    <h3>No events yet</h3>
                    <p>Add your first event to get started!</p>
                  </div>
                ) : (
                  events.map(ev => (
                    <EventCard key={ev.id} event={ev} onDelete={deleteEvent} onEdit={handleEditEvent} onRefresh={refreshEvents} />
                  ))
                )}
              </div>
            )}
          </>
        )}

        {/* ─── REGISTRATIONS TAB ─── */}
        {tab === 'registrations' && <AdminRegistrationsView />}

        {/* ─── USERS TAB ─── */}
        {tab === 'users' && (
          <>
            <form className="admin-form-card" onSubmit={handleCreateUser}>
              <h3 className="admin-form-title">👤 Create New User</h3>
              <div className="admin-form-row three-col">
                <Field label="Email" required>
                  <Input type="email" placeholder="user@krmu.edu.in" value={userForm.email} onChange={setU('email')} required />
                </Field>
                <Field label="Password" required>
                  <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={setU('password')} required />
                </Field>
                <Field label="Role">
                  <Select value={userForm.role} onChange={setU('role')}>
                    <option value="student">🎓 Student</option>
                    <option value="coordinator">🎯 Coordinator</option>
                    <option value="admin">🛡️ Admin</option>
                  </Select>
                </Field>
              </div>
              {userMsg && <p className={userMsg.startsWith('❌') || userMsg.startsWith('⚠️') ? 'admin-form-error' : 'admin-alert-success-inline'}>{userMsg}</p>}
              <button className="admin-btn-submit" type="submit" disabled={creatingUser}>
                {creatingUser ? '⏳ Creating...' : '✅ Create User'}
              </button>
            </form>

            <div className="admin-users-section">
              <h3 className="admin-subsection-title">📋 Existing Users</h3>
              <AdminUsersView refreshTrigger={usersRefresh} />
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;