import { Link } from "react-router-dom";

function RegistrationTabs({ active }) {
  const individualIsActive = active === "individual";
  const organizationIsActive = active === "organization";

  return (
    <nav className="reg-tabs" aria-label="Registration role">
      <Link
        to="/register/individual"
        className={`reg-tab${individualIsActive ? " reg-tab-active" : ""}`}
        aria-current={individualIsActive ? "page" : undefined}
      >
        Individual
      </Link>

      <Link
        to="/register/organization"
        className={`reg-tab${organizationIsActive ? " reg-tab-active" : ""}`}
        aria-current={organizationIsActive ? "page" : undefined}
      >
        Organization
      </Link>
    </nav>
  );
}

export default RegistrationTabs;
