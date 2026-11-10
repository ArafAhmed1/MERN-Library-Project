import Book from './models/Book.js';
import BorrowRequest from './models/BorrowRequest.js';
import ReturnRequest from './models/ReturnRequest.js';
import User from './models/User.js';
import express from 'express';
import connectDB from './config/db.js';
import dotenv from 'dotenv';
import path from 'path';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import borrowRequestRoutes from "./routes/borrowRequestRoutes.js";
import borrowRoutes from "./routes/borrowRoutes.js";
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { protect, admin } from './middleware/authMiddleware.js';
import {
  createFallbackCover,
  fetchResource,
} from './utils/bookResources.js';

dotenv.config();
const app = express();

app.use(express.json());

const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
  'http://localhost:5173',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  methods: ['GET', 'POST', 'DELETE', 'PUT'],
  credentials: true,
}));

const port = process.env.PORT || 5000;
connectDB();

app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use("/api/borrowRequests", borrowRequestRoutes);
app.use("/api/borrow", borrowRoutes);

// Public Routes: Books browsing
app.get('/api', async (req, res) => {
  try {
    const [homePageBooks, totalBooks] = await Promise.all([
      Book.aggregate([
        { $sample: { size: 6 } },
        { $project: { title: 1, coverImageLink: 1, _id: 1 } }
      ]),
      Book.countDocuments()
    ]);
    res.json({ books: homePageBooks, totalBooks });
  } catch (error) {
    console.error('Error fetching homepage books:', error);
    res.status(500).json({ message: 'Error fetching homepage books' });
  }
});

app.get('/api/bookshelf', async (req, res) => {
  try {
    const books = await Book.find();
    res.json(books);
  } catch (error) {
    console.error('Error fetching books:', error);
    res.status(500).json({ message: 'Error fetching books' });
  }
});

app.get('/api/bookshelf/:id', async (req, res) => {
  try {
    const bookId = req.params.id;
    const book = await Book.findById(bookId, 'title author pdfLink coverImageLink availableCopies');

    if (!book) {
      return res.status(404).send({ message: "Book not found" });
    }
    
    res.json({
      ...book.toObject(),
      pdfAvailable: Boolean(book.pdfLink),
      coverImageLink: book.coverImageLink || `/api/bookshelf/${bookId}/cover`,
    });
  } catch (error) {
    console.error("Error fetching book:", error);
    res.status(500).send({ message: "Server error", error: error.message });
  }
});

app.get('/api/bookshelf/:id/pdf', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id, 'title author pdfLink coverImageLink');

    if (!book) {
      return res.status(404).send({ message: 'Book not found' });
    }

    const pdfUrl = book.pdfLink;
    if (!pdfUrl) {
      return res.status(404).send({
        message: 'No publicly available PDF is available for this book.',
      });
    }

    const pdfResponse = await fetchResource(pdfUrl);
    if (!pdfResponse.ok) {
      return res.status(pdfResponse.status).send({ message: 'Unable to fetch PDF' });
    }

    const pdfBuffer = Buffer.from(await pdfResponse.arrayBuffer());
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
      'Cache-Control': 'private, max-age=3600',
    });
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Error proxying book PDF:', error);
    return res.status(502).send({ message: 'Unable to load PDF' });
  }
});

app.get('/api/bookshelf/:id/details', async (req, res) => {
  try {
    const bookId = req.params.id;
    const book = await Book.findById(bookId, 'title author genre publishedYear description pdfLink coverImageLink availableCopies');

    if (!book) {
      return res.status(404).send({ message: "Book not found" });
    }
    
    res.json({
      ...book.toObject(),
      pdfAvailable: Boolean(book.pdfLink),
      coverImageLink: book.coverImageLink || `/api/bookshelf/${bookId}/cover`,
    });
  } catch (error) {
    console.error("Error fetching book:", error);
    res.status(500).send({ message: "Server error", error: error.message });
  }
});

app.get('/api/bookshelf/:id/cover', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id, 'title author pdfLink coverImageLink');
    if (!book) return res.status(404).send({ message: 'Book not found' });

    if (book.coverImageLink) {
      const coverResponse = await fetchResource(book.coverImageLink);
      if (coverResponse.ok) {
        const contentType = coverResponse.headers.get('content-type') || 'image/jpeg';
        res.set('Content-Type', contentType);
        return res.send(Buffer.from(await coverResponse.arrayBuffer()));
      }
    }

    res.set('Content-Type', 'image/svg+xml');
    return res.send(createFallbackCover(book.title, book.author));
  } catch (error) {
    console.error('Error serving book cover:', error);
    res.set('Content-Type', 'image/svg+xml');
    return res.send(createFallbackCover('Book', ''));
  }
});

app.get('/api/books/filter', async (req, res) => {
  try {
    const { author, genre } = req.query;
    const filter = {};

    if (author) {
      filter.author = new RegExp(author, 'i');
    }

    if (genre) {
      filter.genre = genre;
    }

    const books = await Book.find(filter);
    res.status(200).json(books);
  } catch (error) {
    res.status(500).json({ message: 'Error filtering books', error });
  }
});

app.get('/api/books/dropdown-options', async (req, res) => {
  try {
    const authors = await Book.distinct('author');
    const genres = await Book.distinct('genre');
    res.status(200).json({ authors, genres });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dropdown options', error });
  }
});

// Protected Route: Borrow request
app.post("/api/borrow", protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;

  try {
    if (!bookId || !userId) {
      return res.status(400).json({ message: "Missing bookId or userId" });
    }
    const borrowRecord = await BorrowRequest.findOne({ bookId, userId });
    if (borrowRecord) {
      return res.status(400).json({ message: "You have already requested to borrow this book." });
    }
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: "User is banned and cannot borrow books." });
    }

    const borrowRequest = new BorrowRequest({
      bookId,
      userId,
      approved: false,
      rejected: false,
      requestDate: new Date(),
    });

    await borrowRequest.save();
    res.status(201).json({ message: "Borrow request created successfully", borrowRequest });
  } catch (error) {
    console.error("Error creating borrow request:", error);
    res.status(500).json({ message: "Failed to create borrow request." });
  }
});

// Dashboard routes (Protected: user profile)
app.get('/api/users/profile/:id', protect, async (req, res) => {
  const { id } = req.params;
  if (req.user._id.toString() !== id && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Not authorized to access this profile' });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      isBanned: user.isBanned,
      borrowedBooks: user.borrowedBooks,
      wishlist: user.wishlist,
      finishedBooks: user.finishedBooks,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/users/profile/:id', protect, async (req, res) => {
  const { name, email } = req.body;
  if (req.user._id.toString() !== req.params.id && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Not authorized to update this profile' });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (name) user.name = name;
    if (email) user.email = email;
    
    const updatedUser = await user.save();
    res.status(200).json({
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      isAdmin: updatedUser.isAdmin,
      isGodAdmin: updatedUser.isGodAdmin,
      isBanned: updatedUser.isBanned,
      createdAt: updatedUser.createdAt,
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

// Change password (Protected)
app.put('/api/users/change-password/:userId', protect, async (req, res) => {
  const { userId } = req.params;
  if (req.user._id.toString() !== userId && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Not authorized to change this password' });
  }

  const { currentPassword, newPassword, confirmPassword } = req.body;
  
  try {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New passwords do not match' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Overdue book notification (Protected)
app.get('/api/users/overdueBooks/:id', protect, async (req, res) => {
  const userId = req.params.id;
  if (req.user._id.toString() !== userId && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  try {
    const user = await User.findById(userId).populate('borrowedBooks.bookId');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentDate = new Date();
    const overdueBooks = (user.borrowedBooks || []).filter((borrowedBook) => {
      if (!borrowedBook.dueDate) return false;
      const dueDate = new Date(borrowedBook.dueDate);
      return dueDate < currentDate && !borrowedBook.isReturned;
    });

    res.json({ overdueBooks });
  } catch (error) {
    console.error('Error in /api/users/overdueBooks/:id:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user borrowed books (Protected)
app.get('/api/borrowed-books/:userId', protect, async (req, res) => {
  const { userId } = req.params;
  if (req.user._id.toString() !== userId && !req.user.isAdmin) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  try {
    const user = await User.findById(userId).populate('borrowedBooks.bookId', 'title author coverImageLink');
    if (!user) {
      return res.status(404).send('User not found');
    }
    res.json(user.borrowedBooks);
  } catch (err) {
    res.status(500).send('Failed to fetch borrowed books');
  }
});

// Submit return request (Protected)
app.post("/api/return-request", protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;

  try {
    if (!userId || !bookId) {
      return res.status(400).json({ message: "User ID and Book ID are required." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const borrowedBook = user.borrowedBooks.find((book) => book.bookId.toString() === bookId.toString());
    if (!borrowedBook) {
      return res.status(404).json({ message: "This book is not borrowed by the user." });
    }

    const returnRequest = new ReturnRequest({
      userId,
      bookId,
    });
    await returnRequest.save();

    res.status(200).json({ message: "Return request submitted successfully!" });
  } catch (error) {
    console.error("Error in return-request endpoint:", error);
    res.status(500).json({ message: "Internal server error." });
  }
});

// Admin Only: Get all return requests
app.get('/api/return-requests', protect, admin, async (req, res) => {
  try {
    const requests = await ReturnRequest.find()
      .populate('userId', 'name email')
      .populate('bookId', 'title author coverImageLink');
      
    res.status(200).json(requests);
  } catch (error) {
    console.error('Error fetching return requests:', error);
    res.status(500).json({ message: "Failed to fetch return requests." });
  }
});

// Admin Only: Approve return request
app.put('/api/return-requests/:id/approve', protect, admin, async (req, res) => {
  const { id } = req.params;
  
  try {
    const returnRequest = await ReturnRequest.findById(id);
    if (!returnRequest) {
      return res.status(404).json({ message: 'Return request not found' });
    }

    const user = await User.findById(returnRequest.userId).populate('borrowedBooks.bookId');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const borrowedBookIndex = user.borrowedBooks.findIndex(
      (book) => book.bookId._id.toString() === returnRequest.bookId.toString()
    );

    if (borrowedBookIndex === -1) {
      return res.status(404).json({ message: "Book not found in user's borrowed books" });
    }

    user.borrowedBooks.splice(borrowedBookIndex, 1);
    await user.save();

    await ReturnRequest.findByIdAndDelete(id);
    
    const book = await Book.findById(returnRequest.bookId);
    if (book) {
      book.availableCopies += 1;
      await book.save();
    }

    res.status(200).json({ message: 'Return request approved and book removed from borrowed list' });
  } catch (error) {
    console.error('Error handling return approval:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Admin Only: Reject return request
app.delete('/api/return-requests/:id/reject', protect, admin, async (req, res) => {
  const { id } = req.params;

  try {
    const request = await ReturnRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Return request not found." });
    }

    await request.deleteOne();
    res.status(200).json({ message: "Return request rejected." });
  } catch (error) {
    console.error('Error rejecting return request:', error);
    res.status(500).json({ message: "Failed to reject return request." });
  }
});

// Admin Only: Get all borrowed books with user and book details
app.get('/api/borrowedBooks/all', protect, admin, async (req, res) => {
  try {
    const users = await User.find({ 'borrowedBooks.0': { $exists: true } })
      .populate('borrowedBooks.bookId', 'title author coverImageLink')
      .select('name email borrowedBooks');

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Protected: Wishlist and finished reading
app.post("/api/wishlist", protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.wishlist.includes(bookId)) {
      return res.status(400).json({ message: "Book already in wishlist" });
    }

    user.wishlist.push(bookId);
    await user.save();
    
    res.status(200).json({ message: "Book added to wishlist" });
  } catch (error) {
    console.error("Error adding to wishlist:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post('/api/finished-reading', protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;

  if (!bookId || !userId) {
    return res.status(400).json({ error: 'Missing bookId or userId' });
  }

  try {
    const user = await User.findById(userId);
    const book = await Book.findById(bookId);
    
    if (!user || !book) {
      return res.status(404).json({ error: 'User or book not found' });
    }

    const isBookAlreadyFinished = user.finishedBooks.some((item) => item.bookId.toString() === bookId);
    if (isBookAlreadyFinished) {
      return res.status(400).json({ error: 'Book already in finished reading list' });
    }

    user.finishedBooks.push({
      bookId: book._id,
      finishedAt: new Date(),
    });

    user.wishlist = user.wishlist.filter((item) => item.toString() !== bookId);
    await user.save();
    
    res.status(201).json(user.finishedBooks);
  } catch (error) {
    console.error('Error saving finished book:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get("/api/users/:userId/books", protect, async (req, res) => {
  const { userId } = req.params;
  if (req.user._id.toString() !== userId && !req.user.isAdmin) {
    return res.status(403).json({ message: "Not authorized" });
  }

  try {
    const user = await User.findById(userId)
      .populate("wishlist")
      .populate("finishedBooks.bookId");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      wishlist: user.wishlist,
      finishedBooks: user.finishedBooks,
    });
  } catch (error) {
    console.error("Error fetching user books:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/wishlist/remove", protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.wishlist = user.wishlist.filter((id) => id.toString() !== bookId);
    await user.save();
    
    res.status(200).json({ message: "Book removed from wishlist" });
  } catch (error) {
    console.error("Error removing from wishlist:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/finished-reading/remove", protect, async (req, res) => {
  const userId = req.user ? req.user._id : req.body.userId;
  const { bookId } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    user.finishedBooks = user.finishedBooks.filter((book) => book.bookId.toString() !== bookId);
    await user.save();
    
    res.status(200).json({ message: "Book removed from finished reading" });
  } catch (error) {
    console.error("Error removing from finished reading:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

const __dirname = path.resolve();

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'frontend', 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'frontend', 'dist', 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('API is running....');
  });
}

app.use(notFound);
app.use(errorHandler);

app.listen(port, () => console.log(`Server running on port ${port}`));
