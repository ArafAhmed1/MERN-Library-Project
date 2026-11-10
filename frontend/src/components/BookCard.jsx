import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";

const BookCard = ({ book, viewMode }) => {
  const [finishedBooks, setFinishedBooks] = useState([]);
  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchUserFinishedBooks = async () => {
      if (!userInfo?._id) return;
      try {
        const { data } = await axios.get(`/api/users/${userInfo._id}/books`);
        setFinishedBooks(data.finishedBooks || []);
      } catch (error) {
        console.error("Failed to fetch user data:", error);
      }
    };

    if (userInfo?._id) {
      fetchUserFinishedBooks();
    } else {
      setFinishedBooks([]);
    }
  }, [userInfo]);

  const isFinished = finishedBooks.some((finishedBook) => {
    const finishedBookId = finishedBook.bookId?._id || finishedBook.bookId;
    return finishedBookId === book._id;
  });

  return (
    <div className={`book-card ${viewMode}`}>
      <Link to={`/book/${book._id}`} className="book-link">
        {viewMode === 'front' ? (
          <img
            src={`/api/bookshelf/${book._id}/cover`}
            alt={book.title}
            className="book-cover-full"
          />
        ) : (
          <div className="book-side-view">
            <div className="book-title-vertical">{book.title}</div>
          </div>
        )}
      </Link>
      {isFinished && (
        <div className="finished-indicator">
          <span>&#10003;</span> {/* Green Tick */}
        </div>
      )}
    </div>
  );
};

export default BookCard;
