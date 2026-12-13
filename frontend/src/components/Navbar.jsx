
import { Link, useNavigate } from "react-router-dom";
import { Leaf, Menu, X } from "lucide-react";
import { useState } from "react";

import { useAuth } from "../context/authContext";
import "./Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, initializing, isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await logout();
    } catch {
      window.alert("Unable to log out. Check your connection and try again.");
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-logo">
        <span className="logo-icon">
          <Leaf size={21} />
        </span>
        <span>
          ReUse<span className="logo-highlight">Hub</span>
        </span>
      </Link>

      <button
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <div className={`nav-links ${menuOpen ? "active" : ""}`}>
        <Link to="/" onClick={() => setMenuOpen(false)}>
          Home
        </Link>
        <a href="#about" onClick={() => setMenuOpen(false)}>
          About Us
        </a>
        <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
          How It Works
        </a>
        <a href="#categories" onClick={() => setMenuOpen(false)}>
          Categories
        </a>

        <div className="nav-auth-mobile">
          {initializing ? null : isAuthenticated ? (
            <>
              <span className="nav-user">{user.name}</span>
              <button type="button" className="login-btn nav-logout-link" onClick={handleLogout}>
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                Login
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)}>
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="nav-buttons">
        {initializing ? null : isAuthenticated ? (
          <>
            <span className="nav-user" title={user.email}>
              {user.name}
            </span>
            <button
              type="button"
              className="signup-btn nav-logout"
              onClick={handleLogout}
            >
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="login-btn">
              Login
            </Link>
            <Link to="/register" className="signup-btn">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
