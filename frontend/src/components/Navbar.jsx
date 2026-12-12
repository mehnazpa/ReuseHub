
import { Link } from "react-router-dom";
import { Leaf, Menu, X } from "lucide-react";
import { useState } from "react";
import "./Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="navbar">
      <Link to="/" className="nav-logo">
        <span className="logo-icon">
          <Leaf size={21} />
        </span>
        <span>ReUse<span className="logo-highlight">Hub</span></span>
      </Link>

      <button
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <div className={`nav-links ${menuOpen ? "active" : ""}`}>
        <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
        <a href="#about" onClick={() => setMenuOpen(false)}>About Us</a>
        <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
          How It Works
        </a>
        <a href="#categories" onClick={() => setMenuOpen(false)}>
          Categories
        </a>
      </div>

      <div className="nav-buttons">
        <Link to="/login" className="login-btn">Login</Link>
        <Link to="/register" className="signup-btn">Get Started</Link>


      </div>
    </nav>
  );
}

export default Navbar;
