import User from "../models/User.js";
import Book from "../models/Book.js";

// Fetch borrowing history of the user
export const getBorrowingHistory = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (req.user && req.user._id.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({ message: "Not authorized to access this history" });
    }

    const user = await User.findById(userId).populate("borrowedBooks.bookId", "title author");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      borrowingHistory: (user.borrowedBooks || []).map((entry) => ({
        bookTitle: entry.bookId?.title || "Unknown Title",
        author: entry.bookId?.author || "Unknown Author",
        dueDate: entry.dueDate,
        overdue: new Date(entry.dueDate) < new Date(),
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching borrowing history", error: error.message });
  }
};

// Notify user about overdue books
export const getOverdueNotifications = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (req.user && req.user._id.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({ message: "Not authorized to access notifications" });
    }

    const user = await User.findById(userId).populate("borrowedBooks.bookId", "title");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const overdueBooks = (user.borrowedBooks || []).filter(
      (entry) => entry.dueDate && new Date(entry.dueDate) < new Date()
    );

    res.status(200).json({
      overdueNotifications: overdueBooks.map((entry) => ({
        bookTitle: entry.bookId?.title || "Unknown Title",
        dueDate: entry.dueDate,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching notifications", error: error.message });
  }
};
