import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import axios from "axios";

const BorrowingHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchHistory = async () => {
      const userId = userInfo?._id;
      if (!userId) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await axios.get(`/api/borrow/history/${userId}`);
        setHistory(data.borrowingHistory || []);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching borrowing history:", error);
        setLoading(false);
      }
    };

    fetchHistory();
  }, [userInfo]);

  if (loading) return <p>Loading...</p>;

  if (history.length === 0) {
    return <p>No borrowing history found.</p>;
  }

  return (
    <div>
      <h2>Borrowing History</h2>
      <ul>
        {history.map((entry, index) => (
          <li key={index}>
            <strong>{entry.bookTitle}</strong> by {entry.author}
            <br />
            Due Date: {new Date(entry.dueDate).toLocaleDateString()}
            {entry.overdue && <span style={{ color: "red" }}> (Overdue)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default BorrowingHistory;
