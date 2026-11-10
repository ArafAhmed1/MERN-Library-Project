import React, { useState, useEffect, useRef } from 'react';
import {
  Navbar,
  Nav,
  Container,
  NavDropdown,
  Badge,
} from 'react-bootstrap';
import {
  FaBook,
  FaSignInAlt,
  FaUser,
  FaFileAlt,
  FaInfoCircle,
  FaList,
  FaBell,
} from 'react-icons/fa';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { useLogoutMutation } from '../slices/usersApiSlice';
import { logout } from '../slices/authSlice';

const Header = () => {
  const [overdueBooks, setOverdueBooks] = useState([]);
  const [showNotification, setShowNotification] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);

  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [logoutApiCall] = useLogoutMutation();

  const notificationRef = useRef(null);
  const navbarRef = useRef(null);

  // Logout handler
  const logoutHandler = async () => {
    try {
      await logoutApiCall().unwrap();
      dispatch(logout());
      setOverdueBooks([]);
      setIsNavOpen(false);
      navigate('/');
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch overdue books
  useEffect(() => {
    const fetchOverdueBooks = async () => {
      if (userInfo?._id) {
        try {
          const { data } = await axios.get(`/api/users/overdueBooks/${userInfo._id}`);
          setOverdueBooks(data.overdueBooks || []);
        } catch (error) {
          console.error('Error fetching overdue books:', error);
        }
      } else {
        setOverdueBooks([]);
      }
    };

    fetchOverdueBooks();
  }, [userInfo]);

  // Handle outside click for notification popover
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotification(false);
      }
      if (navbarRef.current && !navbarRef.current.contains(event.target)) {
        setIsNavOpen(false);
      }
    };

    document.addEventListener('click', handleOutsideClick);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
    };
  }, []);

  const handleNotificationClick = (e) => {
    e.stopPropagation();
    setShowNotification((prev) => !prev);
  };

  const handleReturnBookClick = () => {
    setShowNotification(false);
    setIsNavOpen(false);
    navigate('/returnBook');
  };

  const handleNavLinkClick = () => {
    setIsNavOpen(false);
  };

  return (
    <header>
      <Navbar
        expand="lg"
        bg="dark"
        variant="dark"
        expanded={isNavOpen}
        onToggle={(expanded) => setIsNavOpen(expanded)}
        ref={navbarRef}
      >
        <Container>
          <Link to="/" className="navbar-brand" onClick={handleNavLinkClick}>
            🕮 LibGen
          </Link>
          <Navbar.Toggle aria-controls="navbarNav" />
          <Navbar.Collapse id="navbarNav">
            <Nav className="ms-auto">
              <Nav.Item>
                <Link
                  to="/allbooks"
                  className="nav-link"
                  onClick={handleNavLinkClick}
                >
                  <FaBook /> Bookshelf
                </Link>
              </Nav.Item>
              <Nav.Item>
                <Link
                  to="/filterBooks"
                  className="nav-link"
                  onClick={handleNavLinkClick}
                >
                  <FaList /> Filter Books
                </Link>
              </Nav.Item>
              <Nav.Item>
                <Link
                  to="/contract"
                  className="nav-link"
                  onClick={handleNavLinkClick}
                >
                  <FaFileAlt /> Contract
                </Link>
              </Nav.Item>
              <Nav.Item>
                <Link
                  to="/about"
                  className="nav-link"
                  onClick={handleNavLinkClick}
                >
                  <FaInfoCircle /> About
                </Link>
              </Nav.Item>

              {userInfo ? (
                <NavDropdown title={userInfo.name} id="username">
                  <NavDropdown.Item as={Link} to="/profile" onClick={handleNavLinkClick}>
                    <FaUser /> Profile
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/history" onClick={handleNavLinkClick}>
                    Borrow History
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/returnBook" onClick={handleNavLinkClick}>
                    Return Book
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/wishlist-finishRead" onClick={handleNavLinkClick}>
                    Your Books
                  </NavDropdown.Item>
                  <NavDropdown.Divider />
                  <NavDropdown.Item onClick={logoutHandler}>
                    <FaSignInAlt /> Logout
                  </NavDropdown.Item>
                </NavDropdown>
              ) : (
                <Nav.Link as={Link} to="/login" onClick={handleNavLinkClick}>
                  <FaUser /> Sign In
                </Nav.Link>
              )}

              {userInfo && userInfo.isAdmin && (
                <NavDropdown title="Admin" id="adminmenu">
                  <NavDropdown.Item as={Link} to="/admin/bookList" onClick={handleNavLinkClick}>
                    Book List
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/addBook" onClick={handleNavLinkClick}>
                    Add Book
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/borrowRequest" onClick={handleNavLinkClick}>
                    Borrow Request
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/borrowList" onClick={handleNavLinkClick}>
                    Borrow List
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/approveReturn" onClick={handleNavLinkClick}>
                    Approve Book Return
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/userList" onClick={handleNavLinkClick}>
                    User List
                  </NavDropdown.Item>
                </NavDropdown>
              )}

              {overdueBooks.length > 0 && (
                <div
                  className="nav-link position-relative d-flex align-items-center"
                  ref={notificationRef}
                  style={{ cursor: 'pointer' }}
                >
                  <FaBell
                    style={{ color: '#ff4d4f', fontSize: '1.2rem' }}
                    onClick={handleNotificationClick}
                  />
                  <Badge
                    pill
                    bg="danger"
                    className="position-absolute top-10 start-100 translate-middle"
                    style={{ fontSize: '0.7rem' }}
                  >
                    {overdueBooks.length}
                  </Badge>
                  {showNotification && (
                    <div
                      className="dropdown-menu show p-3 shadow"
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: '100%',
                        zIndex: 1050,
                        minWidth: '220px',
                      }}
                    >
                      <p className="mb-2 text-dark">
                        You have {overdueBooks.length} overdue book{overdueBooks.length > 1 ? 's' : ''}.
                      </p>
                      <button
                        className="btn btn-danger btn-sm w-100"
                        onClick={handleReturnBookClick}
                      >
                        Return Books
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
};

export default Header;
