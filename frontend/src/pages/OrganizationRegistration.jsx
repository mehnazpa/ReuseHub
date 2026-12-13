import { useState } from "react";
import { Info } from "lucide-react";

import CertificateUpload from "../components/CertificateUpload";
import FormField from "../components/FormField";
import PasswordField from "../components/PasswordField";
import RegistrationIntro from "../components/RegistrationIntro";
import RegistrationTabs from "../components/RegistrationTabs";
import {
  MIN_PASSWORD_LENGTH,
  isEmail,
  isPhone,
  validateCertificate,
} from "../utils/registrationValidation";
import "./Registration.css";

const initialValues = {
  organizationName: "",
  email: "",
  phone: "",
  address: "",
  registrationNumber: "",
  password: "",
  confirmPassword: "",
};

function validate(values, certificate) {
  const errors = {};

  if (!values.organizationName.trim()) {
    errors.organizationName = "Enter your organization name.";
  }

  if (!values.email.trim()) {
    errors.email = "Enter your organization email address.";
  } else if (!isEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone.trim()) {
    errors.phone = "Enter your phone number.";
  } else if (!isPhone(values.phone)) {
    errors.phone = "Enter a valid phone number.";
  }

  if (!values.address.trim()) {
    errors.address = "Enter your organization address.";
  }

  if (!values.registrationNumber.trim()) {
    errors.registrationNumber = "Enter your registration number.";
  }

  const certificateError = validateCertificate(certificate);
  if (certificateError) {
    errors.certificate = certificateError;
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

function OrganizationRegistration() {
  const [values, setValues] = useState(initialValues);
  const [certificate, setCertificate] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setStatus("");
  };

  const handleCertificateSelect = (file) => {
    setCertificate(file);
    setErrors((current) => ({
      ...current,
      certificate: file
        ? validateCertificate(file)
        : "Registration certificate is required.",
    }));
    setStatus("");
  };

  const handleCertificateRemove = () => {
    setCertificate(null);
    setErrors((current) => ({ ...current, certificate: "" }));
    setStatus("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const nextErrors = validate(values, certificate);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus("");
      return;
    }

    // TODO: Send the registration payload to the backend as multipart form data.
    // POST /api/auth/register/organization
    //
    // const formData = new FormData();
    // Object.entries(values).forEach(([key, value]) => formData.append(key, value));
    // formData.append("certificate", certificate);
    //
    // const response = await fetch("/api/auth/register/organization", {
    //   method: "POST",
    //   body: formData,
    // });
    //
    // On success, show the pending-verification message and navigate to /login.
    setStatus(
      "Your details look good. Our team will review your certificate once the registration service is connected."
    );
  };

  return (
    <div className="reg-page">
      <div className="reg-layout">
        <RegistrationIntro
          eyebrow="NGO & Nonprofit Onboarding"
          title="Register Your Organization"
          description="Verified nonprofits can publish community resource drives, receive multi-donor contributions, and confirm deliveries."
          signInPrompt="Already registered?"
        >
          <aside className="reg-notice">
            <Info size={18} aria-hidden="true" />
            <div>
              <strong>Admin verification required</strong>
              Every organization is reviewed by a ReUseHub administrator. You
              will be notified by email after your certificate has been
              verified.
            </div>
          </aside>
        </RegistrationIntro>

        <div className="reg-form-column">
          <RegistrationTabs active="organization" />

          <form className="reg-form" noValidate onSubmit={handleSubmit}>
            <FormField
              id="organizationName"
              label="Organization Name"
              error={errors.organizationName}
              className="reg-full"
            >
              <input
                id="organizationName"
                name="organizationName"
                type="text"
                value={values.organizationName}
                onChange={handleChange}
                placeholder="HopeBridge Literacy Foundation"
                autoComplete="organization"
                required
                aria-invalid={Boolean(errors.organizationName)}
                aria-describedby={
                  errors.organizationName ? "organizationName-error" : undefined
                }
              />
            </FormField>

            <FormField id="email" label="Email" error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                value={values.email}
                onChange={handleChange}
                placeholder="contact@hopebridge.org"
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
                placeholder="+1 (555) 482-9104"
                autoComplete="tel"
                required
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
            </FormField>

            <FormField
              id="address"
              label="Address"
              error={errors.address}
              className="reg-full"
            >
              <input
                id="address"
                name="address"
                type="text"
                value={values.address}
                onChange={handleChange}
                placeholder="412 Maple Avenue, Suite 200, Greenwood, OR 97205"
                autoComplete="street-address"
                required
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "address-error" : undefined}
              />
            </FormField>

            <FormField
              id="registrationNumber"
              label="Registration Number"
              error={errors.registrationNumber}
              className="reg-full"
            >
              <input
                id="registrationNumber"
                name="registrationNumber"
                type="text"
                value={values.registrationNumber}
                onChange={handleChange}
                placeholder="NGO-2026-4819"
                className="reg-mono"
                required
                aria-invalid={Boolean(errors.registrationNumber)}
                aria-describedby={
                  errors.registrationNumber
                    ? "registrationNumber-error"
                    : undefined
                }
              />
            </FormField>

            <CertificateUpload
              file={certificate}
              error={errors.certificate}
              onSelect={handleCertificateSelect}
              onRemove={handleCertificateRemove}
            />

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
              placeholder="Re-enter password"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />

            <div className="reg-full reg-actions">
              <button type="submit" className="reg-submit">
                Submit Organization Registration
              </button>
            </div>

            {status ? (
              <p className="reg-form-status" role="status">
                {status}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  );
}

export default OrganizationRegistration;
