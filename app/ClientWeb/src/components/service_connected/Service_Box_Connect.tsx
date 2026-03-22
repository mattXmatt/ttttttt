import "./Service_Box_Connect.css";
import { SERVICES, type ServiceInfo } from "../../utils/services";

export type ServiceBoxConnectProps = {
  title: string;
  displayTitle?: string;
  providerId?: string;
  isConnected: boolean;
  onConnect: () => void;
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

const getTextColor = (backgroundColor: string, fallback: string) => {
  const cleanHex = backgroundColor.replace("#", "");
  const normalizedHex =
    cleanHex.length === 3
      ? cleanHex.split("").map((char) => `${char}${char}`).join("")
      : cleanHex.length === 4
        ? cleanHex
            .slice(0, 3)
            .split("")
            .map((char) => `${char}${char}`)
            .join("")
        : cleanHex.length === 6 || cleanHex.length === 8
          ? cleanHex.slice(0, 6)
          : "";

  if (!normalizedHex) return fallback;

  const rgb = [
    parseInt(normalizedHex.slice(0, 2), 16),
    parseInt(normalizedHex.slice(2, 4), 16),
    parseInt(normalizedHex.slice(4, 6), 16),
  ];

  if (rgb.some(Number.isNaN)) return fallback;

  const brightness = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000;
  return brightness > 165 ? "#111111" : "#ffffff";
};

export default function ServiceBoxConnect({
  title,
  displayTitle,
  providerId,
  isConnected,
  onConnect,
}: ServiceBoxConnectProps) {
  const service = resolveServiceInfo(
    [title, displayTitle || "", providerId || ""].filter(Boolean)
  );
  const backgroundColor = isConnected ? service?.color || "#4b5563" : "#686161";
  const textColor = getTextColor(backgroundColor, "#ffffff");
  const readableTitle = toReadableTitle(displayTitle || title);
  const connectedRoute = service ? `/Services/${service.name}` : null;
  const connectLabel = isConnected
    ? `${readableTitle} connected`
    : `Connect ${readableTitle}`;

  return (
    <div
      className={`page_service_connect_box ${isConnected ? "is-connected" : "is-disconnected"}`}
      style={{ backgroundColor, cursor: isConnected ? "default" : "pointer" }}
      role={isConnected ? undefined : "button"}
      tabIndex={isConnected ? -1 : 0}
      aria-label={connectLabel}
      onClick={() => {
        if (!isConnected) onConnect();
      }}
      onKeyDown={(e) => {
        if (!isConnected && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onConnect();
        }
      }}
    >
      <div className="service_connect_logo_container">
        {service?.image && (
          <img src={service.image} alt={readableTitle} className="service_connect_logo" />
        )}
      </div>

      <h2 className="service_connect_title" style={{ color: textColor }}>
        {readableTitle}
      </h2>

      {isConnected ? (
        connectedRoute ? (
          <a
            href={connectedRoute}
            className="connected_link"
            style={{ color: textColor }}
            aria-label={`Open ${readableTitle} service page`}
          >
            Connected
          </a>
        ) : (
          <span className="service_connected_status" style={{ color: textColor }}>
            Connected
          </span>
        )
      ) : (
        <span className="service_connect_status" style={{ color: textColor }}>
          Connect
        </span>
      )}
    </div>
  );
}
