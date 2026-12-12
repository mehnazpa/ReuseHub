
import { PackageCheck, Users, Handshake } from "lucide-react";
import "./ImpactStats.css";

function ImpactStats() {
  const stats = [
    {
      icon: <PackageCheck size={23} />,
      number: "0+",
      label: "Resources Shared"
    },
    {
      icon: <Users size={23} />,
      number: "0+",
      label: "People Reached"
    },
    {
      icon: <Handshake size={23} />,
      number: "0+",
      label: "NGOs Connected"
    }
  ];

  return (
    <section className="impact-section">
      <div className="impact-container">
        {stats.map((stat, index) => (
          <div className="impact-card" key={index}>
            <div className="impact-icon">
              {stat.icon}
            </div>

            <div>
              <h2>{stat.number}</h2>
              <p>{stat.label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default ImpactStats;
