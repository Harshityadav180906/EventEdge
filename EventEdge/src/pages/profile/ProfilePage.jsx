import React, { useState, useEffect } from 'react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import './ProfilePage.css';

const ProfilePage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (!error) setProfile(data);
      setLoading(false);
    };
    fetchProfile();
  }, [user]);

  if (loading) return <div className="profile-loading">Loading profile...</div>;

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-avatar">
          <span>👤</span>
        </div>
        <h1 className="profile-name">{profile?.full_name || user?.email?.split('@')[0] || 'User'}</h1>
        <p className="profile-email">{user?.email}</p>
        <span className={`profile-role-badge role-${profile?.role || 'student'}`}>
          {(profile?.role || 'student').charAt(0).toUpperCase() + (profile?.role || 'student').slice(1)}
        </span>

        <div className="profile-info">
          <div className="info-row">
            <span className="info-label">User ID</span>
            <span className="info-value">{user?.id?.slice(0, 12)}...</span>
          </div>
          <div className="info-row">
            <span className="info-label">Email Verified</span>
            <span className="info-value">{user?.email_confirmed_at ? 'Yes' : 'No'}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Joined</span>
            <span className="info-value">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;