import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import '../src/styles/UserBorrowedBooks.css';

const UserBorrowedBooks = () => {
  const [overdueBooks, setOverdueBooks] = useState([]);
  const [nonOverdueBooks, setNonOverdueBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [returnRequests, setReturnRequests] = useState({});

  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchBorrowedBooks = async () => {
      const userId = userInfo?._id;
      if (!userId) return;

      try {
        const { data } = await axios.get(`/api/borrowed-books/${userId}`);
        const overdue = [];
        const nonOverdue = [];

        data.forEach(({ bookId, dueDate, isReturned, returnRequest }) => {
          if (new Date(dueDate) < new Date() && !isReturned) {
            overdue.push({ bookId, dueDate, returnRequest });
          } else if (!isReturned) {
            nonOverdue.push({ bookId, dueDate, returnRequest });
          }
        });

        setOverdueBooks(overdue);
        setNonOverdueBooks(nonOverdue);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching borrowed books:", err);
        setError("Failed to load borrowed books.");
        setLoading(false);
      }
    };

    const storedReturnRequests = JSON.parse(localStorage.getItem("returnRequests")) || {};
    setReturnRequests(storedReturnRequests);

    fetchBorrowedBooks();
  }, [userInfo]);

  const handleReturnRequest = async (bookId) => {
    const userId = userInfo?._id;
    try {
      const response = await axios.post("/api/return-request", { userId, bookId });
      alert(response.data.message);

      setReturnRequests((prev) => {
        const newReturnRequests = { ...prev, [bookId]: "pending" };
        localStorage.setItem("returnRequests", JSON.stringify(newReturnRequests));
        return newReturnRequests;
      });
    } catch (err) {
      console.error("Error submitting return request:", err);
      alert(err.response?.data?.message || "Failed to submit return request.");
    }
  };

  if (loading) return <p>Loading borrowed books...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="user-borrowed-books">
      <h2>Borrowed Books</h2>

      <div className="user-borrowed-books-section">
        <h3>Overdue Books</h3>
        {overdueBooks.length === 0 ? (
          <p>No overdue books.</p>
        ) : (
          <ul className="user-borrowed-books-list">
            {overdueBooks.map(({ bookId, dueDate }) => (
              <li key={bookId._id} className="user-borrowed-book-item">
                <img src={`/api/bookshelf/${bookId._id}/cover`} alt={bookId.title} width={50} />
                <p>
                  <strong>{bookId.title}</strong> by {bookId.author}
                </p>
                <p>Due Date: {new Date(dueDate).toLocaleDateString()}</p>
                {/* Show "Pending Admin Approval", "Rejected", or "Approved" */}
                {returnRequests[bookId._id] === "pending" ? (
                  <p>Pending Admin Approval</p>
                ) : returnRequests[bookId._id] === "rejected" ? (
                  <>
                    <p>Return Request Rejected</p>
                    <button onClick={() => handleReturnRequest(bookId._id)}>Request Return Again</button>
                  </>
                ) : returnRequests[bookId._id] === "approved" ? (
                  <p>Return Approved</p>
                ) : (
                  <button onClick={() => handleReturnRequest(bookId._id)}>Return Book</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="user-borrowed-books-section">
        <h3>Other Borrowed Books</h3>
        {nonOverdueBooks.length === 0 ? (
          <p>No other borrowed books.</p>
        ) : (
          <ul className="user-borrowed-books-list">
            {nonOverdueBooks.map(({ bookId, dueDate }) => (
              <li key={bookId._id} className="user-borrowed-book-item">
                <img src={`/api/bookshelf/${bookId._id}/cover`} alt={bookId.title} width={50} />
                <p>
                  <strong>{bookId.title}</strong> by {bookId.author}
                </p>
                <p>Due Date: {new Date(dueDate).toLocaleDateString()}</p>
                {/* Show "Pending Admin Approval", "Rejected", or "Approved" */}
                {returnRequests[bookId._id] === "pending" ? (
                  <p>Pending Admin Approval</p>
                ) : returnRequests[bookId._id] === "rejected" ? (
                  <>
                    <p>Return Request Rejected</p>
                    <button onClick={() => handleReturnRequest(bookId._id)}>Request Return Again</button>
                  </>
                ) : returnRequests[bookId._id] === "approved" ? (
                  <p>Return Approved</p>
                ) : (
                  <button onClick={() => handleReturnRequest(bookId._id)}>Return Book</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default UserBorrowedBooks;
