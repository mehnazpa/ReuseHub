
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  Search,
  Package,
  Inbox,
  ClipboardList,
  Building2,
  History,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Recycle,
  Leaf,
  Heart,
  CheckCircle,
} from "lucide-react";

import { useAuth } from "../context/authContext";
import { apiRequest } from "../utils/api";
import "./IndividualDashboard.css";

function IndividualDashboard() {
  const navigate = useNavigate();
  const { user, logout, initializing } = useAuth();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (initializing) return;

    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (user.role !== "individual") {
      navigate("/", { replace: true });
      return;
    }

    let cancelled = false;

    async function fetchDonations() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/donations/mine");

        if (!cancelled) {
          setDonations(data.donations || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load your donations.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDonations();

    return () => {
      cancelled = true;
    };
  }, [user, initializing, navigate]);

  const availableCount = donations.filter(
    (item) => item.status === "available"
  ).length;

  const reservedCount = donations.filter(
    (item) => item.status === "reserved"
  ).length;

  const completedCount = donations.filter(
    (item) => item.status === "donated"
  ).length;

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log out.");
    }
  };

  const firstName = user?.name
    ? user.name.trim().split(" ")[0]
    : "there";

  const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/donor/dashboard" },
    { label: "Add Donation", icon: PlusCircle, path: "/donor/add-donation" },
    { label: "Browse Donations", icon: Search, path: "/donor/browse-donations" },
    { label: "My Listings", icon: Package, path: "#my-listings" },
    { label: "Requests Received", icon: Inbox, path: null },
    { label: "My Requests", icon: ClipboardList, path: null },
    { label: "NGO Requirements", icon: Building2, path: null },
    { label: "Donation History", icon: History, path: null },
    { label: "Notifications", icon: Bell, path: null },
    { label: "Profile", icon: User, path: null },
  ];

  if (initializing) {
    return <div className="dashboard-loading">Loading your account...</div>;
  }

  return (
    <div className="individual-dashboard">
      {menuOpen && (
        <button
          className="dashboard-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      <aside className={`dashboard-sidebar ${menuOpen ? "open" : ""}`}>
        <div>
          <div className="dashboard-brand">
            <span className="brand-icon"><Recycle size={23} /></span>
            <span>ReUseHub</span>
            <button
              className="sidebar-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="dashboard-navigation">
            {navigation.map((item) => {
              const Icon = item.icon;

              if (item.path === null) {
                return (
                  <div className="dashboard-nav-disabled" key={item.label}>
                    <Icon size={19} />
                    <span>{item.label}</span>
                    <small>Coming soon</small>
                  </div>
                );
              }

              if (item.path.startsWith("#")) {
                return (
                  <a
                    href={item.path}
                    className="dashboard-nav-link"
                    key={item.label}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </a>
                );
              }

              return (
                <NavLink
                  to={item.path}
                  key={item.label}
                  end
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `dashboard-nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <button className="dashboard-logout" onClick={handleLogout}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <button
              className="dashboard-menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <span className="account-badge">Individual Account</span>
          </div>

          <div className="dashboard-user">
            <div className="user-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <span>{user?.name || "User"}</span>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div>
              <p className="dashboard-eyebrow">YOUR COMMUNITY DASHBOARD</p>
              <h1>Welcome back, {firstName}!</h1>
              <p>
                Every item you share makes a difference. Here's your donation
                activity.
              </p>
            </div>

            <button
              className="dashboard-primary-button"
              onClick={() => navigate("/donor/add-donation")}
            >
              <PlusCircle size={18} />
              Add Donation
            </button>
          </section>

          {error && (
            <div className="dashboard-error" role="alert">
              {error}
              <button onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          )}

          <section className="dashboard-stats">
            <div className="dashboard-stat-card">
              <div className="stat-icon green"><Package /></div>
              <p>Total Donations</p>
              <h2>{loading ? "—" : donations.length}</h2>
              <span>Items you've listed</span>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-icon blue"><Leaf /></div>
              <p>Available Listings</p>
              <h2>{loading ? "—" : availableCount}</h2>
              <span>Currently available</span>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-icon orange"><Heart /></div>
              <p>Reserved</p>
              <h2>{loading ? "—" : reservedCount}</h2>
              <span>Awaiting handover</span>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-icon purple"><CheckCircle /></div>
              <p>Completed</p>
              <h2>{loading ? "—" : completedCount}</h2>
              <span>Marked as donated</span>
            </div>
          </section>

          <section className="dashboard-listings" id="my-listings">
            <div className="dashboard-section-heading">
              <div>
                <h2>My Recent Donations</h2>
                <p>Manage the items you've shared with the community.</p>
              </div>

              <button
                className="dashboard-text-button"
                onClick={() => navigate("/donor/add-donation")}
              >
                Add New +
              </button>
            </div>

            {loading ? (
              <div className="dashboard-empty">Loading your donations...</div>
            ) : donations.length === 0 ? (
              <div className="dashboard-empty">
                <Package size={35} />
                <h3>No donations yet</h3>
                <p>Your listed donations will appear here.</p>
                <button
                  className="dashboard-primary-button"
                  onClick={() => navigate("/donor/add-donation")}
                >
                  <PlusCircle size={18} />
                  Add Your First Donation
                </button>
              </div>
            ) : (
              <div className="dashboard-donation-grid">
                {donations.slice(0, 6).map((donation) => (
                  <article
                    className="dashboard-donation-card"
                    key={donation._id}
                  >
                    {donation.photos?.[0] ? (
                      <img
                        src={donation.photos[0]}
                        alt={donation.itemName}
                        className="donation-image"
                      />
                    ) : (
                      <div className="donation-image-placeholder">
                        <Package size={35} />
                      </div>
                    )}

                    <div className="donation-card-content">
                      <div className="donation-card-top">
                        <span className="donation-category">
                          {donation.category}
                        </span>
                        <span className={`donation-status ${donation.status}`}>
                          {donation.status}
                        </span>
                      </div>

                      <h3>{donation.itemName}</h3>
                      <p>{donation.description || "No description provided."}</p>

                      <div className="donation-card-footer">
                        <span>Quantity: {donation.quantity}</span>
                        <span>{donation.condition}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-impact">
            <div className="impact-icon"><Leaf size={27} /></div>
            <div>
              <h2>Small actions create a greener community.</h2>
              <p>
                Thank you for choosing to reuse, share, and make resources
                available to others.
              </p>
            </div>
          </section>

          <footer className="dashboard-footer">
            ReUseHub · Reuse more, waste less.
          </footer>
        </div>
      </main>
    </div>
  );
}

export default IndividualDashboard;
