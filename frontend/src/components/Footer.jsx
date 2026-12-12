
import { Link } from "react-router-dom";
import {
  Leaf,
  Mail,
  MapPin,
  Phone,
  Heart
} from "lucide-react";

import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">

      <div className="footer-container">

        <div className="footer-brand">

          <Link to="/" className="footer-logo">
            <Leaf size={23} />
            ReUseHub
          </Link>

          <p>
            Connecting unused resources with people
            who need them. Together, let's build a
            sustainable and caring community.
          </p>

        </div>

        


        <div className="footer-contact">
          <h3>Contact Us</h3>

          <p><Mail size={16} /> support@reusehub.com</p>
          <p><Phone size={16} /> Contact information coming soon</p>
          <p><MapPin size={16} /> Connecting Communities</p>
        </div>

      </div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} ReUseHub.
          All rights reserved.
        </p>

        <p>
          Made with <Heart size={14} fill="currentColor" />
          for a better tomorrow.
        </p>
      </div>

    </footer>
  );
}

export default Footer;
