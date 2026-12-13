import { Link } from "react-router-dom";

import illustration from "../assets/registration-illustration.png";

function RegistrationIntro({
  eyebrow,
  title,
  description,
  signInPrompt,
  children,
}) {
  return (
    <aside className="reg-intro">
      <div>
        <p className="reg-eyebrow">{eyebrow}</p>
        <h1 className="reg-title">{title}</h1>
        <p className="reg-description">{description}</p>
      </div>

      <img
        className="reg-illustration"
        src={illustration}
        alt="Eco-friendly botanical illustration of sprouting leaves and a donation box"
      />

      {children}

      <div className="reg-signin">
        <span>{signInPrompt}</span>
        <Link to="/login">Sign in</Link>
      </div>
    </aside>
  );
}

export default RegistrationIntro;
