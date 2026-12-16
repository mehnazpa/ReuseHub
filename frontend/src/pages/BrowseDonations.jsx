
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Recycle,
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
  RefreshCw,
  MapPin,
} from "lucide-react";

import { apiRequest } from "../utils/api";
import "./BrowseDonations.css";

const categories = [
  { label: "All Categories", value: "all" },
  { label: "Donation Bundles", value: "Bundle" },
  { label: "Books", value: "Books" },
  { label: "Clothing", value: "Clothing" },
  { label: "Furniture", value: "Furniture" },
  { label: "Electronics", value: "Electronics" },
  { label: "Household Items", value: "Household" },
  { label: "Other", value: "Other" },
];

const conditions = [
  "Any Condition",
  "New",
  "Like New",
  "Good",
  "Fair",
];

function BrowseDonations() {
  const [donations, setDonations] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  const [condition, setCondition] = useState("Any Condition");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDonations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/donations/available");
      setDonations(data.donations || []);
    } catch (err) {
      setError(err.message || "Unable to load donations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDonations();
  }, [fetchDonations]);

  const locations = useMemo(() => {
    const uniqueLocations = donations
      .map((donation) => {
        const city = donation.pickupDetails?.city;
        const state = donation.pickupDetails?.state;

        return city && state ? `${city}, ${state}` : "";
      })
      .filter(Boolean);

    return [...new Set(uniqueLocations)];
  }, [donations]);

  const filteredDonations = useMemo(() => {
    return donations.filter((donation) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        donation.itemName?.toLowerCase().includes(searchText) ||
        donation.description?.toLowerCase().includes(searchText) ||
        donation.category?.toLowerCase().includes(searchText);

      const matchesCategory =
        category === "all" ||
        (category === "Bundle"
          ? donation.isBundle
          : !donation.isBundle && donation.category === category);

      const matchesCondition =
        condition === "Any Condition" ||
        donation.condition === condition;

      const donationLocation = donation.pickupDetails?.city &&
        donation.pickupDetails?.state
        ? `${donation.pickupDetails.city}, ${donation.pickupDetails.state}`
        : "";

      const matchesLocation =
        location === "all" || donationLocation === location;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesCondition &&
        matchesLocation
      );
    });
  }, [donations, search, category, condition, location]);

  return (
    <div className="browse-layout">

      {/* Sidebar */}
      <aside className="browse-sidebar">
        <Link to="/" className="browse-logo">
          <span className="browse-logo-icon">
            <Recycle size={22} />
          </span>
          <span>ReUseHub</span>
        </Link>

        <nav className="browse-navigation">
          <Link to="/" className="browse-nav-link">
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link to="/donor/add-donation" className="browse-nav-link">
            <PlusCircle size={19} />
            Add Donation
          </Link>

          <Link to="/donations" className="browse-nav-link active">
            <Search size={19} />
            Browse Donations
          </Link>

          <a href="#my-listings" className="browse-nav-link">
            <Package size={19} />
            My Listings
          </a>

          <a href="#requests-received" className="browse-nav-link">
            <Inbox size={19} />
            Requests Received
          </a>

          <a href="#my-requests" className="browse-nav-link">
            <ClipboardList size={19} />
            My Requests
          </a>

          <a href="#ngo-requirements" className="browse-nav-link">
            <Building2 size={19} />
            NGO Requirements
          </a>

          <a href="#history" className="browse-nav-link">
            <History size={19} />
            Donation History
          </a>

          <a href="#notifications" className="browse-nav-link">
            <Bell size={19} />
            Notifications
          </a>

          <a href="#profile" className="browse-nav-link">
            <User size={19} />
            Profile
          </a>
        </nav>

        <Link to="/login" className="browse-logout">
          <LogOut size={19} />
          Logout
        </Link>
      </aside>

      {/* Main content */}
      <div className="browse-main">

        <header className="browse-topbar">
          <div className="browse-topbar-user">
            <span className="browse-avatar">RU</span>
            <div>
              <strong>ReUseHub Member</strong>
              <span>Community</span>
            </div>
          </div>
        </header>

        <main className="browse-content">

          <section className="browse-page-heading">
            <h1>Browse Available Donations</h1>
            <p>
              Manually explore community listings and request the
              exact items you need.
            </p>
          </section>

          {/* Search and filters */}
          <section className="browse-filter-panel">

            <div className="browse-search-box">
              <Search size={20} />
              <input
                type="search"
                placeholder="Search books, coats, desks..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            >
              <option value="all">All Locations</option>
              {locations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by condition"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
            >
              {conditions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

          </section>

          {/* Results heading */}
          <section className="browse-listing-heading">
            <div>
              <h2>Available Items</h2>
              <p>
                {loading
                  ? "Loading donations..."
                  : `${filteredDonations.length} items found`}
              </p>
            </div>

            <button
              type="button"
              className="browse-refresh"
              onClick={fetchDonations}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </section>

          {/* Loading */}
          {loading && (
            <div className="browse-empty-state">
              <RefreshCw className="browse-loading-icon" size={32} />
              <p>Loading available donations...</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="browse-empty-state browse-error-state">
              <p>{error}</p>
              <button type="button" onClick={fetchDonations}>
                Try Again
              </button>
            </div>
          )}

          {/* No donations */}
          {!loading && !error && filteredDonations.length === 0 && (
            <div className="browse-empty-state">
              <Package size={42} />
              <h3>No donations found</h3>
              <p>
                Try changing your search or filter options.
              </p>
            </div>
          )}

          {/* Donation cards */}
          {!loading && !error && filteredDonations.length > 0 && (
            <section className="browse-donation-grid">
              {filteredDonations.map((donation) => (
                <article
                  className="browse-donation-card"
                  key={donation._id}
                >
                  <div className="browse-card-image">
                    {donation.photos?.length > 0 ? (
                      <img
                        src={donation.photos[0]}
                        alt={donation.itemName}
                      />
                    ) : (
                      <div className="browse-image-placeholder">
                        <Package size={42} />
                        <span>No image available</span>
                      </div>
                    )}
                  </div>

                  <div className="browse-card-body">

                    <div className="browse-card-badges">
                      <span className="browse-category-badge">
                        {donation.isBundle
                          ? "Donation Bundle"
                          : donation.category}
                      </span>

                      <span className="browse-condition-badge">
                        {donation.isBundle
                          ? `${donation.bundleItems?.length || 0} Items`
                          : donation.condition}
                      </span>
                    </div>

                    <h3>{donation.bundleName || donation.itemName}</h3>

                    <p className="browse-card-description">
                      {donation.description}
                    </p>

                    {donation.isBundle &&
                      donation.bundleItems?.length > 0 && (
                        <div className="browse-bundle-items">
                          <strong>Bundle includes:</strong>
                          {donation.bundleItems.map((item, index) => (
                            <span key={`${item.name}-${index}`}>
                              {item.name} — Qty {item.quantity}
                            </span>
                          ))}
                        </div>
                      )}

                    <div className="browse-card-meta">
                      <span>
                        Donor: {donation.contactName}
                      </span>

                      <span>
                        <MapPin size={14} />
                        {donation.pickupDetails?.city || "Location unavailable"}
                      </span>

                      <span>
                        Quantity: {donation.quantity}
                      </span>

                      <span>
                        {donation.availability}
                      </span>
                    </div>

                  </div>

                  <footer className="browse-card-footer">
                    <button
                      type="button"
                      disabled
                      title="The donation request feature is not connected yet."
                    >
                      Request {donation.isBundle ? "Bundle / Items" : "This Item"}
                    </button>
                  </footer>

                </article>
              ))}
            </section>
          )}

        </main>

        <footer className="browse-footer">
          <div>
            <div className="browse-footer-logo">
              <Recycle size={20} />
              <strong>ReUseHub</strong>
            </div>
            <p>
              Community Resource Sharing and Donation Management System.
            </p>
          </div>

          <div className="browse-footer-contact">
            <strong>Contact</strong>
            <span>hello@reusehub.org</span>
            <span>© 2026 ReUseHub</span>
          </div>
        </footer>

      </div>
    </div>
  );
}

export default BrowseDonations;
