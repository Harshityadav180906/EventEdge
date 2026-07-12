import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useEvents } from '../../hooks/useEvents';
import './AdminDashboard.css';

// ─── Loading Screen Component ───────────────────────────────────────────────
function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner" />
        <p className="loading-text">{message}</p>
      </div>
    </div>
  );
}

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

function PosterUploader({ onChange, existingPosterUrl }) {
  const ref = useRef();
  const [preview, setPreview] = useState(existingPosterUrl || null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (existingPosterUrl) {
      setPreview(existingPosterUrl);
    }
  }, [existingPosterUrl]);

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
          <div className="poster-overlay"><span>Change Poster</span></div>
        </>
      ) : (
        <div className="poster-placeholder">
          <span className="poster-icon">&#128193;</span>
          <span className="poster-text">Drop poster here or <u>browse</u></span>
          <span className="poster-hint">PNG, JPG, WEBP - max 5 MB</span>
        </div>
      )}
    </div>
  );
}

function EventForm({ onSuccess, editingEvent = null, onCancelEdit }) {
  const isEditing = !!editingEvent;

  const blank = { title: '', category: 'tech', date: '', venue: '', prize: '', team: '', description: '' };
  const [form, setForm] = useState(isEditing ? { ...editingEvent } : blank);
  const [poster, setPoster] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEditing) {
      setForm({ ...editingEvent });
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

      const eventData = { ...form, poster_url };

      if (isEditing) {
        const { error: updateErr } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', editingEvent.id);
        if (updateErr) throw updateErr;
        onSuccess?.('Event updated successfully!');
      } else {
        const { error: insErr } = await supabase.from('events').insert([eventData]);
        if (insErr) throw insErr;
        onSuccess?.('Event published successfully!');
      }

      setForm(blank);
      setPoster(null);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h3 className="form-title">{isEditing ? 'Edit Event' : 'New Event'}</h3>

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
          <Input placeholder="Rs 1,00,000" value={form.prize} onChange={set('prize')} />
        </Field>
      </div>

      <Field label="Team Size">
        <Input placeholder="Team of 2-4" value={form.team} onChange={set('team')} />
      </Field>

      <Field label="Description">
        <Textarea rows={3} placeholder="Brief description of the event..." value={form.description} onChange={set('description')} />
      </Field>

      <Field label="Event Poster">
        <PosterUploader onChange={setPoster} existingPosterUrl={form.poster_url} />
      </Field>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        {isEditing && (
          <button
            type="button"
            className="btn-cancel"
            onClick={onCancelEdit}
            disabled={saving}
          >
            Cancel
          </button>
        )}
        <button className="btn-submit" type="submit" disabled={saving}>
          {saving ? (isEditing ? 'Updating...' : 'Publishing...') : (isEditing ? 'Save Changes' : 'Publish Event')}
        </button>
      </div>
    </form>
  );
}

function EventCard({ event, onDelete, onEdit, onRefresh }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    setDeleting(true);

    try {
      const { error } = await supabase.from('events').delete().eq('id', event.id);

      if (error) {
        console.error('Delete error:', error);
        alert('Failed to delete event: ' + error.message);
      } else {
        // Call the parent's delete handler to update local state
        onDelete?.(event.id);
      }
    } catch (err) {
      console.error('Delete exception:', err);
      alert('Error deleting event: ' + (err.message || 'Unknown error'));
    } finally {
      // Always refresh to ensure UI is in sync, even if local state update failed
      onRefresh?.();
      setDeleting(false);
    }
  };

  const CAT_COLOR = { tech: '#3b82f6', cultural: '#f59e0b', sports: '#10b981' };
  const color = CAT_COLOR[event.category] || '#7c3aed';

  return (
    <div className="event-card">
      {event.poster_url ? (
        <img src={event.poster_url} alt={event.title} className="event-poster" />
      ) : (
        <div className="event-poster-placeholder" style={{ background: `${color}15` }}>
          <span style={{ color, fontSize: '2.5rem' }}>&#127914;</span>
        </div>
      )}
      <div className="event-body">
        <span className="event-badge" style={{ background: `${color}15`, color }}>{event.category}</span>
        <h4 className="event-title">{event.title}</h4>
        <p className="event-meta">{event.date && new Date(event.date).toDateString()} {event.venue && ` - ${event.venue}`}</p>
        {event.prize && <p className="event-prize">{event.prize}</p>}
      </div>
      <div className="event-foot">
        <button className="btn-sm btn-ghost">Attendees</button>
        <div className="event-actions">
          <button className="btn-sm btn-edit" onClick={() => onEdit?.(event)}>
            Edit
          </button>
          <button className="btn-sm btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? '...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CSV Export Helper ──────────────────────────────────────────────────────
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

  const csvLines = [];
  csvLines.push(headers.map(escape).join(','));

  for (const row of rows) {
    csvLines.push(headers.map((h) => escape(row[h])).join(','));
  }

  const csv = csvLines.join(newline);

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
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
    const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' };
    return <span className={`badge ${map[status]}`}>{status}</span>;
  };

  const handleExportCSV = () => {
    const exportData = filtered.map((reg) => ({
      'Student Name': reg.full_name,
      'Email': reg.profiles?.email || reg.email,
      'Phone': reg.phone || 'N/A',
      'Department': reg.department,
      'Year of Study': reg.year_of_study,
      'Event Title': reg.events?.title || 'N/A',
      'Event Date': reg.events?.date ? new Date(reg.events.date).toLocaleDateString() : 'N/A',
      'Event Venue': reg.events?.venue || 'N/A',
      'Reason': reg.reason || '-',
      'Status': reg.status,
      'Registered On': new Date(reg.created_at).toLocaleDateString(),
    }));

    const statusLabel = filter === 'all' ? 'all' : filter;
    const filename = `registrations_${statusLabel}_${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(filename, exportData);
  };

  if (loading) return <LoadingScreen message="Loading registrations..." />;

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
        <button className="btn-export" onClick={handleExportCSV} disabled={filtered.length === 0}>
          Download CSV
        </button>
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
                      <button className="btn-approve" onClick={() => updateStatus(reg.id, 'approved')}>Approve</button>
                      <button className="btn-reject" onClick={() => updateStatus(reg.id, 'rejected')}>Reject</button>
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

// ─── User Management View ─────────────────────────────────────────────────────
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

        data = (data2 || []).map(u => ({
          ...u,
          full_name: null,
          is_active: true,
        }));
        setHasIsActiveColumn(false);
      } else if (error) {
        throw error;
      } else {
        data = (data || []).map(u => ({
          ...u,
          full_name: u.full_name || null,
          is_active: u.is_active !== false,
        }));
        setHasIsActiveColumn(true);
      }

      setUsers(data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      alert('Failed to load users: ' + err.message);
    }
    setLoading(false);
  };

  const updateRole = async (userId, newRole) => {
    setUpdating(userId);
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      alert('Failed to update role: ' + error.message);
    } else {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    }
    setUpdating(null);
  };

  const toggleActive = async (userId, currentActive) => {
    if (!hasIsActiveColumn) {
      alert('Please add the "is_active" column to the profiles table first.');
      return;
    }
    setUpdating(userId);
    const newStatus = !currentActive;
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: newStatus })
      .eq('id', userId);

    if (error) {
      alert('Failed to update status: ' + error.message);
    } else {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: newStatus } : u));
    }
    setUpdating(null);
  };

  const handleExportUsersCSV = () => {
    const exportData = filteredUsers.map((u) => ({
      'Full Name': u.full_name || 'N/A',
      'Email': u.email || 'N/A',
      'Role': u.role,
      'Status': u.is_active ? 'Active' : 'Deactivated',
      'Created On': new Date(u.created_at).toLocaleDateString(),
    }));

    const roleLabel = roleFilter === 'all' ? 'all' : roleFilter;
    const filename = `users_${roleLabel}_${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(filename, exportData);
  };

  const filteredUsers = users
    .filter(u => roleFilter === 'all' || u.role === roleFilter)
    .filter(u => {
      const q = searchQuery.toLowerCase();
      const nameMatch = (u.full_name || '').toLowerCase().includes(q);
      const emailMatch = (u.email || '').toLowerCase().includes(q);
      return nameMatch || emailMatch;
    });

  const getRoleBadge = (role) => {
    const map = {
      admin: { class: 'badge-admin', label: 'Admin' },
      coordinator: { class: 'badge-coordinator', label: 'Coordinator' },
      student: { class: 'badge-student', label: 'Student' },
    };
    const r = map[role] || { class: 'badge-default', label: role };
    return <span className={`badge ${r.class}`}>{r.label}</span>;
  };

  if (loading) return <LoadingScreen message="Loading users..." />;

  return (
    <>
      {!hasIsActiveColumn && (
        <div className="alert-info">
          <strong>Note:</strong> Your profiles table is missing the is_active and full_name columns.
          The user list will still work, but activation/deactivation is disabled until you add them.
          Run this SQL in Supabase SQL Editor:
          <code>
            ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true; ALTER TABLE profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
          </code>
        </div>
      )}

      <div className="users-toolbar">
        <div className="users-search">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-bar users-filter">
          {[
            ['all', 'All'],
            ['student', 'Students'],
            ['coordinator', 'Coordinators'],
            ['admin', 'Admins']
          ].map(([key, label]) => (
            <button key={key} className={roleFilter === key ? 'active' : ''} onClick={() => setRoleFilter(key)}>
              {label} ({key === 'all' ? users.length : users.filter(u => u.role === key).length})
            </button>
          ))}
          <button className="btn-export" onClick={handleExportUsersCSV} disabled={filteredUsers.length === 0}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table users-table">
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
              <tr key={user.id} className={!user.is_active ? 'row-inactive' : ''}>
                <td data-label="User">
                  <div className="user-info">
                    <div className="user-avatar">
                      {(user.full_name || user.email || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="user-details">
                      <strong>{user.full_name || 'Unnamed User'}</strong>
                      <small>{user.email || 'No email'}</small>
                    </div>
                  </div>
                </td>
                <td data-label="Role">
                  {getRoleBadge(user.role)}
                  <select
                    className="role-select"
                    value={user.role}
                    onChange={(e) => updateRole(user.id, e.target.value)}
                    disabled={updating === user.id}
                  >
                    <option value="student">Student</option>
                    <option value="coordinator">Coordinator</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td data-label="Status">
                  <span className={`status-dot ${user.is_active ? 'active' : 'inactive'}`}>
                    {user.is_active ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td data-label="Joined">{new Date(user.created_at).toLocaleDateString()}</td>
                <td data-label="Actions">
                  <button
                    className={`btn-sm ${user.is_active ? 'btn-danger' : 'btn-approve'}`}
                    onClick={() => toggleActive(user.id, user.is_active)}
                    disabled={updating === user.id || !hasIsActiveColumn}
                    title={!hasIsActiveColumn ? 'Add is_active column first' : ''}
                  >
                    {updating === user.id ? '...' : (user.is_active ? 'Deactivate' : 'Activate')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
          <div className="empty-state">
            {searchQuery ? 'No users match your search.' : 'No users found.'}
          </div>
        )}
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
  const [editingEvent, setEditingEvent] = useState(null);
  const { events, loading, deleteEvent, refreshEvents } = useEvents('all');
  const [tab, setTab] = useState('events');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [usersRefresh, setUsersRefresh] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const setU = (k) => (e) => setUserForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserMsg('');

    try {
      // Step 1: Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({ 
        email: userForm.email, 
        password: userForm.password 
      });

      if (authError) {
        setUserMsg('Error: ' + authError.message);
        setCreatingUser(false);
        return;
      }

      if (!authData.user) {
        setUserMsg('Error: User creation failed - no user returned');
        setCreatingUser(false);
        return;
      }

      // Step 2: Upsert the profile row (insert if not exists, update if exists)
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ 
          id: authData.user.id, 
          email: userForm.email,
          role: userForm.role 
        }, { 
          onConflict: 'id',
          ignoreDuplicates: false  // This will update if exists
        });

      if (profileError) {
        console.error('Profile error:', profileError);
        setUserMsg('User created but profile update failed: ' + profileError.message);
      } else {
        setUserMsg(`User created with role: ${userForm.role}`);
        setUserForm({ email: '', password: '', role: 'student' });
        setUsersRefresh(prev => prev + 1); // Trigger users list refresh
      }
    } catch (err) {
      console.error('Create user error:', err);
      setUserMsg('Error: ' + (err.message || 'Something went wrong'));
    }

    setCreatingUser(false);
  };

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setShowEventForm(true);
    setEventMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingEvent(null);
    setShowEventForm(false);
    setEventMsg('');
  };

  const handleEventSuccess = (msg) => {
    setEventMsg(msg);
    setEditingEvent(null);
    setShowEventForm(false);
    refreshEvents?.();
  };

  if (initialLoading) {
    return <LoadingScreen message="Loading EventEdge Admin..." />;
  }

  return (
    <div className="dashboard-layout">
      <button
        className="sidebar-toggle"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        &#9776;
      </button>

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <nav className="sidebar-menu">
          <button className={`menu-item ${tab === 'events' ? 'active' : ''}`} onClick={() => { setTab('events'); setShowEventForm(false); setEditingEvent(null); setSidebarOpen(false); }}>
            Events
          </button>
          <button className={`menu-item ${tab === 'registrations' ? 'active' : ''}`} onClick={() => { setTab('registrations'); setSidebarOpen(false); }}>
            Registrations
          </button>
          <button className={`menu-item ${tab === 'users' ? 'active' : ''}`} onClick={() => { setTab('users'); setSidebarOpen(false); }}>
            Users
          </button>
        </nav>
        <div className="sidebar-footer">Admin Panel</div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">
        {tab === 'events' && (
          <>
            <div className="section-header">
              <div>
                <h1 className="section-title">Events</h1>
                <p className="section-subtitle">Manage all EventEdge 2025 events</p>
              </div>
              <button
                className="btn-action"
                onClick={() => {
                  if (showEventForm && editingEvent) {
                    handleCancelEdit();
                  } else {
                    setShowEventForm(v => !v);
                    setEditingEvent(null);
                    setEventMsg('');
                  }
                }}
              >
                {showEventForm ? 'Cancel' : 'Add Event'}
              </button>
            </div>

            {eventMsg && <div className="alert-success">{eventMsg}</div>}

            {showEventForm && (
              <EventForm
                onSuccess={handleEventSuccess}
                editingEvent={editingEvent}
                onCancelEdit={handleCancelEdit}
              />
            )}

            {loading ? (
              <LoadingScreen message="Loading events..." />
            ) : (
              <div className="events-grid">
                {events.length === 0 ? (
                  <p className="empty-state">No events yet. Add your first one!</p>
                ) : (
                  events.map(ev => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      onDelete={deleteEvent}
                      onEdit={handleEditEvent}
                      onRefresh={refreshEvents}
                    />
                  ))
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
                <h1 className="section-title">Users</h1>
                <p className="section-subtitle">Manage students, coordinators, and admins</p>
              </div>
            </div>

            <form className="form-card" onSubmit={handleCreateUser}>
              <h3 className="form-title">Create New User</h3>
              <div className="form-row">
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
              </div>
              {userMsg && <p className={userMsg.startsWith('Error') ? 'form-error' : 'alert-success-inline'}>{userMsg}</p>}
              <button className="btn-submit" type="submit" disabled={creatingUser}>
                {creatingUser ? 'Creating...' : 'Create User'}
              </button>
            </form>

            <div className="users-section">
              <h3 className="section-subtitle">Existing Users</h3>
              <AdminUsersView refreshTrigger={usersRefresh} />
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;