import React, { useEffect, useState } from 'react';
import { FaArrowRight, FaBookOpen, FaCompass, FaSearch } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import BookDisplay from '../src/components/BookDisplay.jsx';
import '../src/styles/HomePage.css';

const HomePage = () => {
    const [books, setBooks] = useState([]); // State to hold books from backend
    const [totalBooks, setTotalBooks] = useState(0);

    useEffect(() => {
    // Fetch books from backend when the component mounts
        const fetchBooks = async () => {
        try {
            const res = await fetch('/api');
            const data = await res.json();
            setBooks(Array.isArray(data) ? data : data.books || []);
            setTotalBooks(Array.isArray(data) ? data.length : data.totalBooks || 0);
        } catch (error) {
            console.error('Error fetching books:', error);
        }
        };

        fetchBooks(); // Call the function to fetch books
    }, []);

    return (
        <main className="home-page">
            <section className="home-hero">
                <div className="home-hero-content">
                    <p className="home-eyebrow"><FaBookOpen /> YOUR NEXT CHAPTER STARTS HERE</p>
                    <h1>Find a story worth staying up for.</h1>
                    <p className="home-hero-copy">
                        Browse a growing collection of books, discover new favorites, and
                        make your reading time feel like your own.
                    </p>
                    <div className="home-hero-actions">
                        <Link to="/allbooks" className="home-primary-action">
                            Explore the bookshelf <FaArrowRight />
                        </Link>
                        <Link to="/filterBooks" className="home-secondary-action">
                            <FaCompass /> Find your genre
                        </Link>
                    </div>
                </div>
                <div className="home-hero-art" aria-hidden="true">
                    <span className="home-art-circle"></span>
                    <div className="home-reading-photo">
                        <img
                            src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1100&q=85"
                            alt=""
                        />
                    </div>
                </div>
            </section>

            <section className="home-highlights" aria-label="Library highlights">
                <div className="home-highlight">
                    <span className="home-highlight-icon"><FaBookOpen /></span>
                    <div><strong>{totalBooks}</strong><span>books to explore</span></div>
                </div>
                <div className="home-highlight">
                    <span className="home-highlight-icon"><FaCompass /></span>
                    <div><strong>Every mood</strong><span>has a story</span></div>
                </div>
                <div className="home-highlight">
                    <span className="home-highlight-icon"><FaSearch /></span>
                    <div><strong>Search smarter</strong><span>find it faster</span></div>
                </div>
            </section>

            <section className="home-arrivals">
                <div className="home-section-heading">
                    <div>
                        <p className="home-eyebrow">FRESH ON THE SHELF</p>
                        <h2>Newest arrivals</h2>
                        <p>Take a look at the latest additions to the collection.</p>
                    </div>
                    <Link to="/allbooks" className="home-text-link">View all books <FaArrowRight /></Link>
                </div>
                <div className="bookshelf">
                    <BookDisplay books={books} />
                </div>
            </section>
        </main>
    );
};

export default HomePage;
