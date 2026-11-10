import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import axios from "axios";

const OverdueNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchNotifications = async () => {
      const userId = userInfo?._id;
      if (!userId) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await axios.get(`/api/borrow/notifications/${userId}`);
        setNotifications(data.overdueNotifications || []);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching notifications:", error);
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [userInfo]);

  if (loading) return <p>Loading...</p>;

  if (notifications.length === 0) {
    return <p>No overdue books.</p>;
  }

  return (
    <div>
      <h2>Overdue Notifications</h2>
      <ul>
        {notifications.map((entry, index) => (
          <li key={index}>
            <strong>{entry.bookTitle}</strong>
            <br />
            Due Date: {new Date(entry.dueDate).toLocaleDateString()}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default OverdueNotifications;
