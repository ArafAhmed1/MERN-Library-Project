import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import '../../src/styles/BookList.css';

const AdminBookList = () => {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const response = await axios.get('/api/admin/books');
        setBooks(response.data);
      } catch (error) {
        console.error('Error fetching books:', error);
        toast.error('Unable to load books.');
      }
    };

    fetchBooks();
  }, []);

  const handleDeleteBook = async (bookId) => {
    try {
      await axios.delete(`/api/admin/books/${bookId}`);
      setBooks((currentBooks) => currentBooks.filter((book) => book._id !== bookId));
      toast.success('Book deleted.');
    } catch (error) {
      console.error('Error deleting book:', error);
      toast.error(error.response?.data?.message || 'Unable to delete book.');
    }
  };

  return (
    <div className="admin-container">
      <div className="add-book-page-header">
        <div>
          <h2>Book List</h2>
          <p>Manage the books currently available in the library.</p>
        </div>
        <Link className="add-book-button" to="/admin/addBook">Add Book</Link>
      </div>

      <table className="book-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Genre</th>
            <th>Published Year</th>
            <th>Available Copies</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {books.length > 0 ? books.map((book) => (
            <tr key={book._id}>
              <td>{book.title}</td>
              <td>{book.author}</td>
              <td>{book.genre}</td>
              <td>{book.publishedYear}</td>
              <td>{book.availableCopies}</td>
              <td>
              <Link
                className="edit-button-bookList"
                to={`/admin/editBook/${book._id}`}
              >
                Edit
              </Link>
                <button
                  className="delete-button-bookList"
                  onClick={() => handleDeleteBook(book._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          )) : (
            <tr><td colSpan="6">No books available</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AdminBookList;
