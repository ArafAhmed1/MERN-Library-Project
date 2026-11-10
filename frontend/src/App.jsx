import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import AllBooks from "../screens/AllBooks.jsx";
import HomePage from "../screens/HomePage.jsx";
import PdfReader from '../screens/PdfReader.jsx';
import BookDetails from "../screens/BookDetails.jsx";
import RegisterScreen from "../screens/RegisterScreen.jsx";
import LoginScreen from "../screens/LoginScreen.jsx";
import UserDashboard from "../screens/UserDashboard.jsx";
import FilterBooks from "../screens/FilterBooks.jsx";
import BookList from "../screens/admin/BookList.jsx";
import AddBook from "../screens/admin/AddBook.jsx";
import UserList from "../screens/admin/UserList.jsx";
import BorrowingScreen from "../screens/BorrowingScreen.jsx";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { logout } from "./slices/authSlice.js";
import AdminBorrowRequests from "../screens/admin/AdminBorrowRequest.jsx";
import UserReturnBook from "../screens/UserReturnBook.jsx";
import AdminApproveReturns from "../screens/admin/AdminApproveReturns.jsx";
import UserWishlistAndFinishRead from "../screens/UserWishlistAndFinishRead.jsx";
import Contract from "../screens/Contact.jsx";
import AboutPage from "../screens/About.jsx";
import BorrowList from "../screens/admin/BorrowList.jsx";
import PrivateRoute from "./components/PrivateRoute.jsx";
import AdminRoute from "./components/AdminRoute.jsx";

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const expirationTime = localStorage.getItem('expirationTime');
    if (expirationTime) {
      const currentTime = new Date().getTime();
      if (currentTime > expirationTime) {
        dispatch(logout());
      }
    }
  }, [dispatch]);

  return (
    <Router>
      <div className="App">
        <Header />

        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/allbooks" element={<AllBooks />} />
          <Route path="/book/:id/details" element={<BookDetails />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/register" element={<RegisterScreen />} />
          <Route path="/filterBooks" element={<FilterBooks />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contract" element={<Contract />} />

          {/* User Protected Routes */}
          <Route element={<PrivateRoute />}>
            <Route path="/book/:id" element={<PdfReader />} />
            <Route path="/profile" element={<UserDashboard />} />
            <Route path="/history" element={<BorrowingScreen />} />
            <Route path="/returnBook" element={<UserReturnBook />} />
            <Route path="/wishlist-finishRead" element={<UserWishlistAndFinishRead />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/admin/bookList" element={<BookList />} />
            <Route path="/admin/addBook" element={<AddBook />} />
            <Route path="/admin/editBook/:id" element={<AddBook />} />
            <Route path="/admin/userList" element={<UserList />} />
            <Route path="/admin/borrowRequest" element={<AdminBorrowRequests />} />
            <Route path="/admin/borrowList" element={<BorrowList />} />
            <Route path="/admin/approveReturn" element={<AdminApproveReturns />} />
          </Route>
        </Routes>

        <ToastContainer position="top-right" autoClose={3500} />
        <Footer />
      </div>
    </Router>
  );
};

export default App;
