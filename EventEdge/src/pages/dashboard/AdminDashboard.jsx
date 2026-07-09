import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useEvents } from '../../hooks/useEvents';
import './AdminDashboard.css';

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

function EventForm({ onSuccess }) {
  const blank = { title: '', category: 'tech', date: '', venue: '', prize: '', team: '', description: '' };
  const [form, setForm] = useState(blank);
  const [poster, setPoster] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

      const { error: insErr } = await supabase.from('events').insert([{ ...form, poster_url }]);
      if (insErr) throw insErr;

      setForm(blank);
      setPoster(null);
      onSuccess?.('Event published successfully!');
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h3 className="form-title">✦ New Event</h3>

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
        <Field label="Prize Pool">
          <Input placeholder="₹1,00,000" value={form.prize} onChange={set('prize')} />
        </Field>
      </div>

      <Field label="Team Size">
        <Input placeholder="Team of 2–4" value={form.team} onChange={set('team')} />
      </Field>

      <Field label="Description">
        <Textarea rows={3} placeholder="Brief description of the event…" value={form.description} onChange={set('description')} />
      </Field>

      <Field label="Event Poster">
        <PosterUploader onChange={setPoster} />
      </Field>

      {error && <p className="form-error">⚠ {error}</p>}

      <button className="btn-submit" type="submit" disabled={saving}>
        {saving ? 'Publishing...' : '🚀 Publish Event'}
      </button>
    </form>
  );
}

function EventCard({ event, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    setDeleting(true);
    await supabase.from('events').delete().eq('id', event.id);
    onDelete?.(event.id);
    setDeleting(false);
  };

  const CAT_COLOR = { tech: '#3b82f6', cultural: '#f59e0b', sports: '#10b981' };
  const color = CAT_COLOR[event.category] || '#7c3aed';

  return (
    <div className="event-card">
      {event.poster_url ? (
        <img src={event.poster_url} alt={event.title} className="event-poster" />
      ) : (
        <div className="event-poster-placeholder" style={{ background: `${color}15` }}>
          <span style={{ color, fontSize: '2.5rem' }}>🎪</span>
        </div>
      )}
      <div className="event-body">
        <span className="event-badge" style={{ background: `${color}15`, color }}>{event.category}</span>
        <h4 className="event-title">{event.title}</h4>
        <p className="event-meta">{event.date && new Date(event.date).toDateString()} {event.venue && `· ${event.venue}`}</p>
        {event.prize && <p className="event-prize">{event.prize}</p>}
      </div>
      <div className="event-foot">
        <button className="btn-sm btn-ghost">👥 Attendees</button>
        <button className="btn-sm btn-danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? '…' : '✕ Delete'}
        </button>
      </div>
    </div>
  );
}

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
      .select(`*, events:event_id (title, date, venue), profiles:student_id (email)`)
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
        {filtered.length === 0 && <div className="empty-state">No registrations found.</div>}
      </div>
    </>
  );
}

const AdminDashboard = () => {
  const [userForm, setUserForm] = useState({ email: '', password: '', role: 'student' });
  const [userMsg, setUserMsg] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventMsg, setEventMsg] = useState('');
  const { events, loading, deleteEvent } = useEvents('all');
  const [tab, setTab] = useState('events');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const setU = (k) => (e) => setUserForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserMsg('');
    const { data, error } = await supabase.auth.signUp({ email: userForm.email, password: userForm.password });
    if (error) {
      setUserMsg('Error: ' + error.message);
    } else {
      await supabase.from('profiles').update({ role: userForm.role }).eq('id', data.user.id);
      setUserMsg(`✓ User created with role: ${userForm.role}`);
      setUserForm({ email: '', password: '', role: 'student' });
    }
    setCreatingUser(false);
  };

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
          <button className={`menu-item ${tab === 'events' ? 'active' : ''}`} onClick={() => { setTab('events'); setShowEventForm(false); setSidebarOpen(false); }}>
            🗓 Events
          </button>
          <button className={`menu-item ${tab === 'registrations' ? 'active' : ''}`} onClick={() => { setTab('registrations'); setSidebarOpen(false); }}>
            📝 Registrations
          </button>
          <button className={`menu-item ${tab === 'users' ? 'active' : ''}`} onClick={() => { setTab('users'); setSidebarOpen(false); }}>
            👤 Users
          </button>
        </nav>
        <div className="sidebar-footer">Admin Panel</div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">
        {tab === 'events' && (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Events</h1>
                <p className="section-subtitle">Manage all EventEdge 2025 events</p>
              </div>
              <button className="btn-action" onClick={() => { setShowEventForm(v => !v); setEventMsg(''); }}>
                {showEventForm ? '✕ Cancel' : '+ Add Event'}
              </button>
            </div>

            {eventMsg && <div className="alert-success">✓ {eventMsg}</div>}

            {showEventForm && <EventForm onSuccess={(msg) => { setEventMsg(msg); setShowEventForm(false); }} />}

            {loading ? (
              <div className="loading-state">Loading events…</div>
            ) : (
              <div className="events-grid">
                {events.length === 0 ? (
                  <p className="empty-state">No events yet. Add your first one!</p>
                ) : (
                  events.map(ev => <EventCard key={ev.id} event={ev} onDelete={deleteEvent} />)
                )}
              </div>
            )}
          </>
        )}

        {tab === 'registrations' && (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Student Registrations</h1>
                <p className="section-subtitle">Review and manage all event applications</p>
              </div>
            </div>
            <AdminRegistrationsView />
          </>
        )}

        {tab === 'users' && (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Create User</h1>
                <p className="section-subtitle">Add students, coordinators, or admins</p>
              </div>
            </div>

            <form className="form-card" onSubmit={handleCreateUser}>
              <h3 className="form-title">👤 New User</h3>
              <Field label="Email *">
                <Input type="email" placeholder="user@krmu.edu.in" value={userForm.email} onChange={setU('email')} required />
              </Field>
              <Field label="Password *">
                <Input type="password" placeholder="Min 6 characters" value={userForm.password} onChange={setU('password')} required />
              </Field>
              <Field label="Role">
                <Select value={userForm.role} onChange={setU('role')}>
                  <option value="student">Student</option>
                  <option value="coordinator">Coordinator</option>
                  <option value="admin">Admin</option>
                </Select>
              </Field>
              {userMsg && <p className={userMsg.startsWith('Error') ? 'form-error' : 'alert-success-inline'}>{userMsg}</p>}
              <button className="btn-submit" type="submit" disabled={creatingUser}>
                {creatingUser ? 'Creating...' : '✓ Create User'}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;