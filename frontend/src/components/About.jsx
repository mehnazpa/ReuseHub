
import {
  Recycle,
  ShieldCheck,
  HeartHandshake,
  Users
} from "lucide-react";

import "./About.css";

function About() {
  const features = [
    {
      icon: <Recycle size={19} />,
      title: "Direct, Intentional Matching",
      description:
        "Connect unused resources with people and organizations that genuinely need them."
    },
    {
      icon: <ShieldCheck size={19} />,
      title: "Verified NGO Accountability",
      description:
        "Verified NGOs can publish requirements and receive contributions transparently."
    },
    {
      icon: <HeartHandshake size={19} />,
      title: "Confirmed Handover Tracking",
      description:
        "Track donation requests, contributions and handovers from beginning to completion."
    }
  ];

  return (
    <section className="about-section" id="about">

      <div className="about-container">

        <div className="about-left">

          <span className="section-tag">About ReUseHub</span>

          <h2>
            Closing the Gap Between
            <span> Surplus and Community Need</span>
          </h2>

          <p className="about-description">
            Every neighbourhood has unused resources, while
            people, communities and NGOs need them. ReUseHub
            bridges this gap by connecting donors, recipients
            and NGOs through a simple and transparent platform.
          </p>

          <div className="about-features">

            {features.map((feature, index) => (
              <div className="about-feature" key={index}>

                <div className="feature-icon">
                  {feature.icon}
                </div>

                <div>
                  <h4>{feature.title}</h4>
                  <p>{feature.description}</p>
                </div>

              </div>
            ))}

          </div>

        </div>

        <div className="about-right">

          <img
            src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1000"
            alt="Books available for reuse and donation"
          />

          <div className="about-info-card">

            <h3>Who ReUseHub Serves</h3>

            <div className="serve-item">
              <Users size={17} />
              <p>Individuals with unused but usable resources.</p>
            </div>

            <div className="serve-item">
              <HeartHandshake size={17} />
              <p>People searching for useful donated items.</p>
            </div>

            <div className="serve-item">
              <ShieldCheck size={17} />
              <p>Verified NGOs with community requirements.</p>
            </div>

          </div>

        </div>

      </div>

    </section>
  );
}

export default About;
