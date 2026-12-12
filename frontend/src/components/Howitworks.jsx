
import {
  PackagePlus,
  Search,
  Handshake,
  ArrowRight
} from "lucide-react";

import "./HowItWorks.css";

function HowItWorks() {
  const steps = [
    {
      number: "01",
      icon: <PackagePlus size={23} />,
      title: "List or Post a Resource",
      description:
        "Individuals list unused but usable items, or NGOs publish the resources their communities need."
    },
    {
      number: "02",
      icon: <Search size={23} />,
      title: "Browse and Request",
      description:
        "Recipients explore available donations, find suitable resources and send a request."
    },
    {
      number: "03",
      icon: <Handshake size={23} />,
      title: "Connect and Hand Over",
      description:
        "Donors and recipients coordinate the handover and help resources find a new purpose."
    }
  ];

  return (
    <section className="how-section" id="how-it-works">

      <div className="how-container">

        <div className="how-heading">
          <span className="section-tag">Simple Process</span>

          <h2>Three Simple Steps from Surplus to Purpose</h2>

          <p>
            Making resource sharing easy, transparent and meaningful
            for everyone in the community.
          </p>
        </div>

        <div className="steps-container">

          {steps.map((step, index) => (
            <div className="step-card" key={index}>

              <div className="step-top">
                <div className="step-icon">
                  {step.icon}
                </div>

                <span className="step-number">
                  {step.number}
                </span>
              </div>

              <h3>{step.title}</h3>

              <p>{step.description}</p>

              {index !== 2 && (
                <ArrowRight className="step-arrow" size={20} />
              )}

            </div>
          ))}

        </div>

      </div>

    </section>
  );
}

export default HowItWorks;
