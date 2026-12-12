
import { Link } from "react-router-dom";
import { ArrowRight, HeartHandshake } from "lucide-react";
import "./CTA.css";

function CTA() {
  return (
    <section className="cta-section">
      <div className="cta-container">

        <div className="cta-icon">
          <HeartHandshake size={32} />
        </div>

        <h2>
          Ready to Give Your Resources
          <span> a Second Life?</span>
        </h2>

        <p>
          Join ReUseHub and become part of a community
          that believes every usable resource deserves
          another chance.
        </p>

        <div className="cta-buttons">
          <Link to="/register" className="cta-primary">
            Join ReUseHub <ArrowRight size={17} />
          </Link>

          <Link to="/login" className="cta-secondary">
            Sign In
          </Link>
        </div>

      </div>
    </section>
  );
}

export default CTA;
