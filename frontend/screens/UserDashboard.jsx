import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { setCredentials } from '../src/slices/authSlice';
import '../src/styles/UserDashboard.css';

const UserDashboard = () => {
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditForm, setShowEditForm] = useState(false);
  const [showChangePasswordForm, setShowChangePasswordForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (!userInfo?._id) return;
      try {
        const { data } = await axios.get(`/api/users/profile/${userInfo._id}`);
        setUser(data);
        setFormData({ name: data.name, email: data.email });
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch user data');
        setLoading(false);
      }
    };
    fetchProfile();
  }, [userInfo]);

  const handleEditProfileSubmit = async (e) => {
    e.preventDefault();
    if (!userInfo?._id) return;
    try {
      const { data } = await axios.put(`/api/users/profile/${userInfo._id}`, formData);
      setUser(data);
      dispatch(setCredentials({ ...userInfo, name: data.name, email: data.email }));
      setShowEditForm(false);
      alert('Profile updated successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!userInfo?._id) return;

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    try {
      await axios.put(`/api/users/change-password/${userInfo._id}`, passwordData);
      setShowChangePasswordForm(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      alert('Password changed successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to change password');
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1 className="welcome-text">{getGreeting()}, {user.name}!</h1>
        <p className="welcome-subtext">Manage your profile and explore your library activity below.</p>
      </header>

      <section className="profile-info">
        <h2>Your Profile Details</h2>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.isAdmin ? 'Admin' : 'Member'}</p>
        <p><strong>Status:</strong> {user.isBanned ? 'Banned' : 'Active'}</p>
        <p><strong>Joined:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
      </section>

      <div className="button-edit-changepass">
        <button onClick={() => setShowEditForm(!showEditForm)}>
          {showEditForm ? 'Cancel' : 'Edit Profile'}
        </button>
        <button onClick={() => setShowChangePasswordForm(!showChangePasswordForm)}>
          {showChangePasswordForm ? 'Cancel' : 'Change Password'}
        </button>
      </div>

      {showEditForm && (
        <form onSubmit={handleEditProfileSubmit}>
          <h2>Edit Profile</h2>
          <div>
            <label>Name:</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Email:</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          <button type="submit">Save Changes</button>
          <button type="button" onClick={() => setShowEditForm(false)}>Cancel</button>
        </form>
      )}

      {showChangePasswordForm && (
        <form onSubmit={handleChangePasswordSubmit}>
          <h2>Change Password</h2>
          <div>
            <label>Current Password:</label>
            <input
              type="password"
              value={passwordData.currentPassword}
              onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
              required
            />
          </div>
          <div>
            <label>New Password:</label>
            <input
              type="password"
              value={passwordData.newPassword}
              onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Confirm New Password:</label>
            <input
              type="password"
              value={passwordData.confirmPassword}
              onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
              required
            />
          </div>
          <button type="submit">Change Password</button>
          <button type="button" onClick={() => setShowChangePasswordForm(false)}>Cancel</button>
        </form>
      )}

      <section className="activity-overview">
        <h2>Your Library Activity</h2>
        <p>Borrowed Books: {user.borrowedBooks ? user.borrowedBooks.length : 0} books currently borrowed</p>
        <p>Wishlist: {user.wishlist ? user.wishlist.length : 0} books saved for later</p>
        <p>Finished Books: {user.finishedBooks ? user.finishedBooks.length : 0} books read so far</p>
      </section>
    </div>
  );
};

export default UserDashboard;
