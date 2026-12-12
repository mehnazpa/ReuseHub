
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import "./Login.css";

function Login() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-page">
      <div className="login-container">

        <div className="login-image-section">
          <img
            src="https://images.unsplash.com/photo-1776057441567-ac16f7b9dd6f?q=80&w=1939&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="Community donation"
          />
          <p>
            Every shared book, winter coat, or desk keeps useful resources
            circulating in our neighbourhood.
          </p>
        </div>

        <div className="login-form-section">
          <span className="login-small-title">Welcome Back</span>

          <h1>Welcome back</h1>
          <p className="login-description">
            Sign in to manage your donations, requests, or NGO activities.
          </p>

          <form>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email address"
              required
            />

            <div className="password-heading">
              <label>Password</label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <div className="password-input">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button type="submit" className="login-submit">
              Sign In
            </button>
          </form>

          <p className="register-link">
            New to ReUseHub? <Link to="/register">Create an account</Link>
          </p>
        </div>

      </div>
    </div>
  );
}

export default Login;
