
import { Link } from "react-router-dom";
import { UserRound, Building2, ArrowRight } from "lucide-react";
import "./Register.css";

function Register() {
  return (
    <div className="register-page">
      <div className="register-container">

        <div className="register-heading">
          <span>JOIN REUSEHUB</span>
          <h1>Create Your Account</h1>
          <p>
            Be part of a community that believes in sharing resources
            and reducing waste.
          </p>
        </div>

        <div className="register-options">

          <div className="register-card">
            <div className="register-icon">
              <UserRound size={32} />
            </div>

            <h2>Individual</h2>

            <p>
              Register as an individual to donate unused items,
              discover available resources, and help your community.
            </p>

            <Link to="/register/individual" className="register-button">
              Register as Individual
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="register-card">
            <div className="register-icon">
              <Building2 size={32} />
            </div>

            <h2>NGO / Organization</h2>

            <p>
              Register your organization to publish resource
              requirements, receive contributions, and support communities.
            </p>

            <Link to="/register/organization" className="register-button">
              Register as NGO
              <ArrowRight size={18} />
            </Link>
          </div>

        </div>

        <p className="existing-account">
          Already have an account?
          <Link to="/login"> Sign In</Link>
        </p>

      </div>
    </div>
  );
}

export default Register;
