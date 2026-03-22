import { Link } from "react-router-dom";
import "./Service_Box.css";
import { SERVICES, type ServiceInfo } from "../../../utils/services";

export type ServiceBoxProps = {
  title: string;
  displayTitle?: string | null;
  providerId?: string | null;
};

const normalizeServiceKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");

const scoreServiceMatch = (candidate: string, serviceName: string) => {
  if (!candidate || !serviceName) return -1;
  if (candidate === serviceName) return 1000 + serviceName.length;
  if (candidate.endsWith(serviceName)) return 600 + serviceName.length;
  if (candidate.startsWith(serviceName)) return 500 + serviceName.length;
  if (candidate.includes(serviceName)) return 400 + serviceName.length;
  if (serviceName.includes(candidate) && candidate.length >= 4) {
    return 300 + candidate.length;
  }
  return -1;
};

const resolveServiceInfo = (keys: string[]): ServiceInfo | undefined => {
  const normalizedKeys = [...new Set(keys.map(normalizeServiceKey).filter(Boolean))];

  let bestMatch: ServiceInfo | undefined;
  let bestScore = -1;

  SERVICES.forEach((service) => {
    const normalizedServiceName = normalizeServiceKey(service.name);
    normalizedKeys.forEach((key) => {
      const score = scoreServiceMatch(key, normalizedServiceName);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = service;
      }
    });
  });

  return bestMatch;
};

const toReadableTitle = (value: string) =>
  value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

export default function ServiceBox({
  title,
  displayTitle,
  providerId,
}: ServiceBoxProps) {
  const service = resolveServiceInfo(
    [title, displayTitle || "", providerId || ""].filter(Boolean)
  );
  const readableTitle = toReadableTitle(displayTitle || title);
  const routeName = service?.name || title;
  const logoSrc = service?.image || null;

  return (
    <Link
      to={`/Services/${encodeURIComponent(routeName)}`}
      className="page_service_box"
      style={{ backgroundColor: service?.color || "#686161" }}
      aria-label={`Open service ${readableTitle}`}
    >
      <div className="service_logo_container">
        {logoSrc ? (
          <img src={logoSrc} alt={readableTitle} className="service_logo" />
        ) : (
          <div className="service_logo_placeholder" />
        )}
      </div>
      <h2 className="service_title">{readableTitle}</h2>
    </Link>
  );
}