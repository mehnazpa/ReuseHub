
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import FormField from "../components/FormField";
import PasswordField from "../components/PasswordField";
import RegistrationIntro from "../components/RegistrationIntro";
import RegistrationTabs from "../components/RegistrationTabs";
import { apiRequest, collectFieldErrors } from "../utils/api";
import {
  MIN_PASSWORD_LENGTH,
  isEmail,
  isPhone,
  isPinCode,
} from "../utils/registrationValidation";
import "./Registration.css";

const initialValues = {
  fullName: "",
  email: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  pinCode: "",
  password: "",
  confirmPassword: "",
};

function validate(values) {
  const errors = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Enter your full name.";
  }

  if (!values.email.trim()) {
    errors.email = "Enter your email address.";
  } else if (!isEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone.trim()) {
    errors.phone = "Enter your phone number.";
  } else if (!isPhone(values.phone)) {
    errors.phone = "Enter a valid phone number.";
  }

  if (!values.street.trim()) {
    errors.street = "Enter your street address.";
  }

  if (!values.city.trim()) {
    errors.city = "Enter your city.";
  }

  if (!values.state.trim()) {
    errors.state = "Enter your state.";
  }

  if (!values.pinCode.trim()) {
    errors.pinCode = "Enter your PIN code.";
  } else if (!isPinCode(values.pinCode)) {
    errors.pinCode = "Enter a valid PIN code.";
  }

  if (!values.password) {
    errors.password = "Create a password.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Re-enter your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function IndividualRegistration() {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setStatus({ type: "", message: "" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setStatus({ type: "", message: "" });

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest("/auth/register/individual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      navigate("/login", {
        replace: true,
        state: {
          notice: data.message,
          from: "/donor/add-donation",
        },
      });
    } catch (error) {
      const fieldErrors = collectFieldErrors(
        error,
        Object.keys(initialValues)
      );

      if (Object.keys(fieldErrors).length > 0) {
        setErrors((current) => ({ ...current, ...fieldErrors }));
      }

      setStatus({
        type: "error",
        message: error.message,
      });

      setSubmitting(false);
    }
  };

  return (
    <div className="reg-page">
      <div className="reg-layout">
        <RegistrationIntro
          eyebrow="Create Account"
          title="Join ReUseHub"
          description="Register as an Individual to both share surplus items and request community resources, or switch to Organization for NGO registration."
          signInPrompt="Already have an account?"
        />

        <div className="reg-form-column">
          <RegistrationTabs active="individual" />

          <form className="reg-form" noValidate onSubmit={handleSubmit}>
            <FormField
              id="fullName"
              label="Full Name"
              error={errors.fullName}
              className="reg-full"
            >
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={values.fullName}
                onChange={handleChange}
                placeholder="Maya Lin"
                autoComplete="name"
                required
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "fullName-error" : undefined}
              />
            </FormField>

            <FormField id="email" label="Email" error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                value={values.email}
                onChange={handleChange}
                placeholder="maya.lin@reusehub.org"
                autoComplete="email"
                required
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
            </FormField>

            <FormField id="phone" label="Phone Number" error={errors.phone}>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={values.phone}
                onChange={handleChange}
                placeholder="+1 (555) 390-1422"
                autoComplete="tel"
                required
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
            </FormField>

            <FormField
              id="street"
              label="Street Address"
              error={errors.street}
              className="reg-full"
            >
              <input
                id="street"
                name="street"
                type="text"
                value={values.street}
                onChange={handleChange}
                placeholder="245 Elmwood Avenue, Apt 4B"
                autoComplete="street-address"
                required
                aria-invalid={Boolean(errors.street)}
                aria-describedby={errors.street ? "street-error" : undefined}
              />
            </FormField>

            <FormField id="city" label="City" error={errors.city}>
              <input
                id="city"
                name="city"
                type="text"
                value={values.city}
                onChange={handleChange}
                placeholder="Greenwood"
                autoComplete="address-level2"
                required
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? "city-error" : undefined}
              />
            </FormField>

            <div className="reg-subgrid">
              <FormField id="state" label="State" error={errors.state}>
                <input
                  id="state"
                  name="state"
                  type="text"
                  value={values.state}
                  onChange={handleChange}
                  placeholder="Oregon"
                  autoComplete="address-level1"
                  required
                  aria-invalid={Boolean(errors.state)}
                  aria-describedby={errors.state ? "state-error" : undefined}
                />
              </FormField>

              <FormField id="pinCode" label="PIN Code" error={errors.pinCode}>
                <input
                  id="pinCode"
                  name="pinCode"
                  type="text"
                  value={values.pinCode}
                  onChange={handleChange}
                  placeholder="97205"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                  aria-invalid={Boolean(errors.pinCode)}
                  aria-describedby={
                    errors.pinCode ? "pinCode-error" : undefined
                  }
                />
              </FormField>
            </div>

            <PasswordField
              id="password"
              label="Password"
              value={values.password}
              onChange={handleChange}
              placeholder="Create a password"
              autoComplete="new-password"
              error={errors.password}
            />

            <PasswordField
              id="confirmPassword"
              label="Confirm Password"
              value={values.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />

            <div className="reg-full reg-actions">
              <button
                type="submit"
                className="reg-submit"
                disabled={submitting}
              >
                {submitting ? "Creating account..." : "Create Individual Account"}
              </button>
            </div>

            {status.message ? (
              <p
                className={`reg-form-status${
                  status.type === "error" ? " reg-form-status--error" : ""
                }`}
                role={status.type === "error" ? "alert" : "status"}
              >
                {status.message}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  );
}

export default IndividualRegistration;
