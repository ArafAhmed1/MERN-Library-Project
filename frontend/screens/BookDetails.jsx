import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import '../src/styles/BookDetails.css';

const BookDetails = () => {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    const fetchBookDetails = async () => {
      try {
        const response = await axios.get(`/api/bookshelf/${id}/details`);
        setBook(response.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching book details:", err);
        setError("Unable to fetch book details. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchBookDetails();
  }, [id]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="book-details-container">
      {book && (
        <>
          <div className="book-info-details">
            <div className="book-cover-container">
              <img
                src={`/api/bookshelf/${book._id}/cover`}
                alt={book.title}
                className="book-details-cover"
              />
            </div>
            <div className="book-details-content">
              <div className="title-author-combo">
                <h1 className="book-title-details">{book.title}</h1>
                <h2 className="book-author-details">By {book.author}</h2>
              </div>
              <div className="book-meta">
                <p><strong>Genre:</strong> {book.genre}</p>
                <p><strong>Published Year:</strong> {book.publishedYear}</p>
                <p><strong>Available Copies:</strong> {book.availableCopies}</p>
              </div>
              <div className="book-description">
                <h4>Description</h4>
                <p>{book.description}</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BookDetails;
