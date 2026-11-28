import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { Document, Page, pdfjs } from "react-pdf";
import { toast } from "react-toastify";
import "../src/styles/PdfReader.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const PdfReader = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [basePageWidth, setBasePageWidth] = useState(420);
  const [fontScale, setFontScale] = useState(1);
  const [error, setError] = useState("");
  const [isTurning, setIsTurning] = useState(false);
  const [turnDirection, setTurnDirection] = useState(1);
  const [isFinished, setIsFinished] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const bookFrameRef = useRef(null);
  const touchStartX = useRef(null);
  const didSwipeRef = useRef(false);

  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const response = await axios.get(`/api/bookshelf/${id}`);
        setBook(response.data);
      } catch (error) {
        console.error("Error fetching book data:", error);
      }
    };

    fetchBook();
  }, [id]);

  useEffect(() => {
    const fetchFinishedStatus = async () => {
      if (!userInfo?._id) return;

      try {
        const response = await axios.get(`/api/users/${userInfo._id}/books`);
        setIsFinished(
          (response.data.finishedBooks || []).some(
            (finishedBook) => (finishedBook.bookId?._id || finishedBook.bookId) === id,
          ),
        );
      } catch (error) {
        console.error("Error fetching finished reading status:", error);
      }
    };

    fetchFinishedStatus();
  }, [id, userInfo]);

  const adjustPageSize = () => {
    const fullscreen = document.fullscreenElement === bookFrameRef.current;
    if (fullscreen) {
      const horizontalSpace = window.innerWidth <= 700 ? 52 : 96;
      const verticalSpace = 24;
      const spreadWidth = window.innerWidth - horizontalSpace;
      const pageWidthByHeight = (window.innerHeight - verticalSpace) * (8.5 / 11);
      setBasePageWidth(Math.max(
        window.innerWidth <= 700
          ? Math.min(spreadWidth, pageWidthByHeight)
          : Math.min((spreadWidth - 32) / 2, pageWidthByHeight),
        180,
      ));
      return;
    }

    const availableWidth = Math.min(window.innerWidth - 96, 900);
    setBasePageWidth(Math.max(window.innerWidth <= 700 ? availableWidth : (availableWidth - 32) / 2, 260));
  };

  useEffect(() => {
    adjustPageSize();
    window.addEventListener("resize", adjustPageSize);
    return () => window.removeEventListener("resize", adjustPageSize);
  }, []);

  const pageWidth = Math.round(basePageWidth * fontScale);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === bookFrameRef.current);
      adjustPageSize();
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await bookFrameRef.current?.requestFullscreen();
      }
    } catch (fullscreenError) {
      console.error("Unable to change fullscreen mode:", fullscreenError);
      toast.error("Fullscreen mode is not available in this browser.");
    }
  };

  const changePages = (direction) => {
    const step = window.innerWidth <= 700 ? 1 : 2;
    const nextPage = Math.min(Math.max(pageNumber + direction * step, 1), pageCount);
    if (nextPage === pageNumber || isTurning) return;

    setTurnDirection(direction);
    setIsTurning(true);
    setPageNumber(nextPage);
    window.setTimeout(() => setIsTurning(false), 420);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") changePages(1);
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") changePages(-1);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pageNumber, pageCount, isTurning]);

  const handleBookDetails = () => {
    navigate(`/book/${book._id}/details`);
  };

  const handleDocumentLoad = ({ numPages }) => {
    setPageCount(numPages);
    setPageNumber(1);
    setError("");
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distance) > 45) {
      didSwipeRef.current = true;
      changePages(distance < 0 ? 1 : -1);
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 450);
    }
    touchStartX.current = null;
  };

  const handlePageClick = (event) => {
    if (didSwipeRef.current) return;
    changePages(event.clientX < window.innerWidth / 2 ? -1 : 1);
  };

  const handleBorrowRequest = async () => {
    if (!userInfo) {
      navigate("/login");
      return;
    }

    try {
      const response = await axios.post("/api/borrow", {
        bookId: id,
        userId: userInfo._id,
      });
      toast.success(response.data.message || "Borrow request sent successfully.");
    } catch (err) {
      console.error("Error sending borrow request:", err);
      toast.error(err.response?.data?.message || "Failed to send borrow request. Please try again.");
    }
  };

  const handleAddToWishlist = async () => {
    if (!userInfo) {
      navigate("/login");
      return;
    }

    try {
      const response = await axios.post("/api/wishlist", {
        bookId: id,
        userId: userInfo._id,
      });
      toast.success(response.data.message || "Book added to wishlist!");
    } catch (err) {
      console.error("Error adding book to wishlist:", err);
      toast.error(err.response?.data?.message || "Failed to add book to wishlist. Please try again.");
    }
  };

  const handleFinishedReading = async () => {
    if (!userInfo) {
      navigate("/login");
      return;
    }

    try {
      if (isFinished) {
        const response = await axios.post("/api/finished-reading/remove", {
          bookId: id,
          userId: userInfo._id,
        });
        setIsFinished(false);
        toast.success(response.data.message || "Book removed from finished reading.");
      } else {
        const response = await axios.post("/api/finished-reading", {
          bookId: id,
          userId: userInfo._id,
        });
        setIsFinished(true);
        toast.success(response.data.message || "Book marked as finished!");
      }
    } catch (err) {
      console.error("Error marking book as finished:", err);
      toast.error(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to update finished reading.",
      );
    }
  };

  return (
    <div className="pdf-reader-container">
      <div
        className="pdf-frame-container"
        ref={bookFrameRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {book ? (
          book.pdfAvailable === false ? (
            <p className="reader-status">
              No publicly available PDF is available for this book.
            </p>
          ) : (
            <Document
              file={`/api/bookshelf/${id}/pdf`}
              onLoadSuccess={handleDocumentLoad}
              onLoadError={(loadError) => {
                console.error("Error loading PDF:", loadError);
                setError("Unable to load this book. Please try again later.");
                toast.error("Unable to load this book. Please try again later.");
              }}
              loading={<p className="reader-status">Opening your book...</p>}
              error={<p className="reader-status">{error || "Unable to load this book."}</p>}
              className={`book-pages ${isTurning ? `page-turning page-turning-${turnDirection > 0 ? "forward" : "backward"}` : ""}`}
            >
              <div className="book-page-spread">
                <button
                  className="page-nav"
                  onClick={() => changePages(-1)}
                  disabled={pageNumber === 1 || isTurning}
                  aria-label="Previous page"
                >
                  ‹
                </button>
                <div className="page-sheet" onClick={handlePageClick}>
                  <Page pageNumber={pageNumber} width={pageWidth} renderTextLayer={false} renderAnnotationLayer={false} />
                  <span className="page-number">{pageNumber}</span>
                </div>
                {pageNumber + 1 <= pageCount && (
                  <div className="page-sheet" onClick={handlePageClick}>
                    <Page pageNumber={pageNumber + 1} width={pageWidth} renderTextLayer={false} renderAnnotationLayer={false} />
                    <span className="page-number">{pageNumber + 1}</span>
                  </div>
                )}
                <button
                  className="page-nav"
                  onClick={() => changePages(1)}
                  disabled={pageNumber >= pageCount || isTurning}
                  aria-label="Next page"
                >
                  ›
                </button>
              </div>
            </Document>
          )
        ) : (
          <p>Loading PDF...</p>
        )}
        {isFullscreen && (
          <button
            className="fullscreen-exit-button"
            onClick={toggleFullscreen}
            aria-label="Exit fullscreen"
          >
            Exit Fullscreen
          </button>
        )}
      </div>

      {pageCount > 0 && (
        <div className="reader-controls">
          <button onClick={() => changePages(-1)} disabled={pageNumber === 1 || isTurning}>Previous</button>
          <span>Pages {pageNumber}-{Math.min(pageNumber + 1, pageCount)} of {pageCount}</span>
          <button onClick={() => changePages(1)} disabled={pageNumber >= pageCount || isTurning}>Next</button>
          <div className="font-size-controls" aria-label="Book text size">
            <button
              onClick={() => setFontScale((scale) => Math.max(0.8, Number((scale - 0.1).toFixed(1))))}
              disabled={fontScale <= 0.8}
              aria-label="Decrease book text size"
            >
              A−
            </button>
            <span>{Math.round(fontScale * 100)}%</span>
            <button
              onClick={() => setFontScale((scale) => Math.min(1.4, Number((scale + 0.1).toFixed(1))))}
              disabled={fontScale >= 1.4}
              aria-label="Increase book text size"
            >
              A+
            </button>
          </div>
          <button className="fullscreen-button" onClick={toggleFullscreen}>
            {isFullscreen ? "⛶ Exit Fullscreen" : "⛶ Fullscreen"}
          </button>
        </div>
      )}

      <div className="bottom-bar">
        <button className="reader-action-button" onClick={handleBookDetails}>
          Book Details
        </button>
        <button
          className="reader-action-button"
          onClick={handleBorrowRequest}
          disabled={book?.availableCopies === 0}
        >
          Borrow Book
        </button>
        <button className="reader-action-button" onClick={handleAddToWishlist}>
          Add to Wishlist
        </button>
        <button className="reader-action-button" onClick={handleFinishedReading}>
          {isFinished ? "Remove from Finished Reading" : "Mark as Finished"}
        </button>
      </div>
    </div>
  );
};

export default PdfReader;
