
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

import { useAuth } from "../context/authContext";
import { apiRequest } from "../utils/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { applySession, initializing, restrictionMessage } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [values, setValues] = useState({ email: "", password: "" });
  const [formStatus, setStatus] = useState(() =>
    location.state?.notice
      ? { type: "success", message: location.state.notice }
      : { type: "", message: "" }
  );
  const [submitting, setSubmitting] = useState(false);

  const status =
    restrictionMessage && formStatus.type !== "error"
      ? { type: "warning", message: restrictionMessage }
      : formStatus;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setStatus({ type: "", message: "" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || initializing) return;

    if (!values.email.trim() || !values.password) {
      setStatus({
        type: "error",
        message: "Enter your email address and password.",
      });
      return;
    }

    setSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      applySession(data);

      if (data.restricted) {
        setValues({ email: "", password: "" });
        setShowPassword(false);
        setSubmitting(false);
        return;
      }

      const requestedPath = location.state?.from;

      const destination =
        requestedPath === "/donor/add-donation"
          ? requestedPath
          : "/donor/dashboard";

      if (data.user?.role === "individual") {
        navigate(destination, { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      setStatus({ type: "error", message: error.message });
      setSubmitting(false);
    }
  };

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

          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              value={values.email}
              onChange={handleChange}
              placeholder="Enter your email address"
              autoComplete="email"
              required
            />

            <div className="password-heading">
              <label htmlFor="password">Password</label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <div className="password-input">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={values.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={submitting || initializing}
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>

            {status.message ? (
              <p
                className={`login-status${
                  status.type === "error" ? " login-status--error" : ""
                }${
                  status.type === "warning" ? " login-status--warning" : ""
                }`}
                role={status.type === "error" ? "alert" : "status"}
              >
                {status.message}
              </p>
            ) : null}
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
