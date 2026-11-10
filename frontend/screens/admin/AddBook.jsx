import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import '../../src/styles/BookList.css';

const emptyBook = {
  title: '',
  author: '',
  genre: '',
  publishedYear: '',
  description: '',
  availableCopies: '',
  totalCopies: '',
  categories: '',
  pdfLink: '',
  coverImageLink: '',
};

const AddBook = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const [book, setBook] = useState(emptyBook);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const navigate = useNavigate();

  const updateField = (field, value) => setBook((current) => ({ ...current, [field]: value }));

  useEffect(() => {
    if (!id) return;

    const fetchBook = async () => {
      try {
        const { data } = await axios.get(`/api/admin/books/${id}`);
        setBook({
          ...data,
          categories: Array.isArray(data.categories) ? data.categories.join(', ') : data.categories || '',
        });
      } catch (error) {
        console.error('Error fetching book for editing:', error);
        toast.error(error.response?.data?.message || 'Unable to load book.');
      }
    };

    fetchBook();
  }, [id]);

  const lookupBook = async () => {
    if (!book.title.trim()) {
      toast.error('Enter a title before looking up a book.');
      return;
    }

    setIsLookingUp(true);
    try {
      const { data } = await axios.get('/api/admin/books/lookup', {
        params: { title: book.title, author: book.author },
      });
      setBook((current) => ({
        ...current,
        ...data,
        categories: data.categories?.join(', ') || current.categories,
      }));
      toast.success(`Book details fetched from ${data.source}. Review them before saving.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to find this book online.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const saveBook = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...book,
        categories: book.categories.split(',').map((category) => category.trim()).filter(Boolean),
        publishedYear: Number(book.publishedYear),
        availableCopies: Number(book.availableCopies),
        totalCopies: Number(book.totalCopies),
      };
      if (isEditing) {
        await axios.put(`/api/admin/books/${id}`, payload);
      } else {
        await axios.post('/api/admin/books', payload);
      }
      toast.success(isEditing ? 'Book updated successfully.' : 'Book added successfully.');
      navigate('/admin/bookList');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to add book.');
    }
  };

  return (
    <div className="admin-container add-book-page">
      <div className="add-book-page-header">
        <div>
          <h2>{isEditing ? 'Edit Book' : 'Add a Book'}</h2>
          <p>{isEditing ? 'Update the book fields and save your changes.' : 'Fill in the details manually or use lookup to prefill them for review.'}</p>
        </div>
        <Link className="cancel-button" to="/admin/bookList">Back to Book List</Link>
      </div>

      <form className="add-book-form" onSubmit={saveBook}>
        <div className="lookup-panel">
          <strong>Online lookup</strong>
          <span>Uses Open Library. It never saves automatically.</span>
          <button type="button" className="add-book-button" onClick={lookupBook} disabled={isLookingUp}>
            {isLookingUp ? 'Looking up...' : 'Fetch details'}
          </button>
        </div>

        <label>Title<input required value={book.title} onChange={(e) => updateField('title', e.target.value)} /></label>
        <label>Author<input required value={book.author} onChange={(e) => updateField('author', e.target.value)} /></label>
        <label>Genre<input value={book.genre} onChange={(e) => updateField('genre', e.target.value)} /></label>
        <label>Published Year<input type="number" value={book.publishedYear} onChange={(e) => updateField('publishedYear', e.target.value)} /></label>
        <label>Description<textarea value={book.description} onChange={(e) => updateField('description', e.target.value)} /></label>
        <label>Available Copies<input required type="number" min="0" value={book.availableCopies} onChange={(e) => updateField('availableCopies', e.target.value)} /></label>
        <label>Total Copies<input required type="number" min="1" value={book.totalCopies} onChange={(e) => updateField('totalCopies', e.target.value)} /></label>
        <label>Categories<input value={book.categories} onChange={(e) => updateField('categories', e.target.value)} placeholder="Fantasy, Classic" /></label>
        <label>PDF URL<input type="url" value={book.pdfLink} onChange={(e) => updateField('pdfLink', e.target.value)} placeholder="https://..." /></label>
        <label>Cover image URL<input type="url" value={book.coverImageLink} onChange={(e) => updateField('coverImageLink', e.target.value)} placeholder="https://..." /></label>
        <div className="form-actions">
          <button type="submit" className="save-button">{isEditing ? 'Update Book' : 'Save Book'}</button>
          <Link className="cancel-button" to="/admin/bookList">Cancel</Link>
        </div>
      </form>
    </div>
  );
};

export default AddBook;
