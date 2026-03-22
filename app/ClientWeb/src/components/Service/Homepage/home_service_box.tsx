import "./home_service_box.css";
import { Link } from "react-router-dom";
import { SERVICES } from "../../../utils/services";

export type ServiceBoxProps = {
    title: string;
}

export default function ServiceBox({ title } : ServiceBoxProps) {
  const service = SERVICES.find(
    (s) => s.name.toLowerCase() === title.toLowerCase()
  );

  return (
    <Link
      to={`/Services/${title}`}
      className="service_box"
      style={{ backgroundColor: service?.color }}
      aria-label={`Open service ${title}`}
    >
      <div className="home_service_box" style={{ backgroundColor: service?.color }}>
        <img src={service?.image} alt={`logo ${title}`} className="home_service_logo" />
        <h2>{title}</h2>
      </div>
    </Link>
  );
}