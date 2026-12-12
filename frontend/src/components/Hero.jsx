
import { Link } from "react-router-dom";
import { ArrowRight, Search, Heart } from "lucide-react";
import "./Hero.css";

function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <span className="hero-tag">
          <Heart size={14} />
          Share More, Waste Less
        </span>

        <h1>
          Give What You Don't Need.
          <span> Find What You Do.</span>
        </h1>

        <p>
          ReUseHub connects individuals and NGOs, making it easier
          to share unused but usable resources. Give your belongings
          a second life and make a difference in someone's community.
        </p>

        <div className="hero-buttons">
          <Link to="/register" className="hero-primary">
            Start Donating <ArrowRight size={17} />
          </Link>

          <Link to="/donations" className="hero-secondary">
            <Search size={17} /> Find Resources
          </Link>
        </div>

        <div className="hero-note">
          <span>♻</span>
          Every resource deserves a second chance.
        </div>
      </div>

      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=1000"
          alt="Community volunteers working together"
        />
        <div className="image-label">
          <Heart size={17} />
          <span>Small acts, meaningful impact.</span>
        </div>
      </div>
    </section>
  );
}

export default Hero;
