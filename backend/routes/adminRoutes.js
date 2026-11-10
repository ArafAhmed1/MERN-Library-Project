import express from 'express';
import Book from '../models/Book.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protect all admin routes
router.use(protect, admin);

// 1. View all books
router.get('/books', async (req, res) => {
  try {
    const books = await Book.find();
    res.json(books);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching books', error: err });
  }
});

router.get('/books/:id([0-9a-fA-F]{24})', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });
    res.json(book);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching book', error: err });
  }
});

router.get('/books/lookup', async (req, res) => {
  const { title, author } = req.query;
  if (!title?.trim()) {
    return res.status(400).json({ message: 'A book title is required' });
  }

  try {
    const query = new URLSearchParams({
      title: title.trim(),
      ...(author?.trim() ? { author: author.trim() } : {}),
      limit: '1',
    });
    const response = await fetch(`https://openlibrary.org/search.json?${query}`, {
      headers: { 'User-Agent': 'LibraryWebApp/1.0' },
    });
    if (!response.ok) {
      return res.status(502).json({ message: 'Book lookup service is unavailable' });
    }

    const result = (await response.json()).docs?.[0];
    if (!result) return res.status(404).json({ message: 'Book not found online' });

    let pdfLink = '';
    const archiveId = result.ebook_access === 'public' ? result.ia?.find((id) => !id.startsWith('bwb_')) : null;
    if (archiveId) {
      const archiveResponse = await fetch(`https://archive.org/metadata/${encodeURIComponent(archiveId)}`);
      if (archiveResponse.ok) {
        const archive = await archiveResponse.json();
        const pdf = archive.files?.find((file) => file.name?.toLowerCase().endsWith('.pdf'));
        if (pdf) {
          pdfLink = `https://archive.org/download/${encodeURIComponent(archiveId)}/${pdf.name
            .split('/').map(encodeURIComponent).join('/')}`;
        }
      }
    }

    return res.json({
      title: result.title || title.trim(),
      author: result.author_name?.[0] || author || '',
      publishedYear: result.first_publish_year || '',
      description: result.first_sentence?.[0] || '',
      categories: result.subject?.slice(0, 5) || [],
      coverImageLink: result.cover_i
        ? `https://covers.openlibrary.org/b/id/${result.cover_i}-L.jpg`
        : '',
      pdfLink,
      source: 'Open Library',
    });
  } catch (error) {
    console.error('Error looking up book:', error);
    return res.status(502).json({ message: 'Book lookup failed' });
  }
});

// 2. Add a new book
router.post('/books', async (req, res) => {
  const {
    title,
    author,
    genre,
    publishedYear,
    description,
    availableCopies,
    totalCopies,
    categories,
    pdfLink,
    coverImageLink,
  } = req.body;

  try {
    const newBook = new Book({
      title,
      author,
      genre,
      publishedYear,
      description,
      availableCopies,
      totalCopies,
      categories,
      pdfLink,
      coverImageLink,
    });

    await newBook.save();
    res.status(201).json(newBook);
  } catch (err) {
    res.status(500).json({ message: 'Error adding book', error: err });
  }
});

// 3. Edit an existing book
router.put('/books/:id', async (req, res) => {
  const {
    title,
    author,
    genre,
    publishedYear,
    description,
    availableCopies,
    totalCopies,
    categories,
    pdfLink,
    coverImageLink,
  } = req.body;

  try {
    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      {
        title,
        author,
        genre,
        publishedYear,
        description,
        availableCopies,
        totalCopies,
        categories,
        pdfLink,
        coverImageLink,
      },
      { new: true }
    );

    res.json(updatedBook);
  } catch (err) {
    res.status(500).json({ message: 'Error editing book', error: err });
  }
});

// 4. Delete a book
router.delete('/books/:id', async (req, res) => {
  try {
    const bookId = req.params.id.trim();

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    await Book.findByIdAndDelete(bookId);
    res.json({ message: 'Book deleted' });
  } catch (err) {
    console.error('Error deleting book:', err);
    res.status(500).json({ message: 'Error deleting book', error: err });
  }
});

export default router;
