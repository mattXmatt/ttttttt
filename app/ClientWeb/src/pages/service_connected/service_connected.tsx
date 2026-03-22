import { useEffect, useState } from "react";
import API from "../../utils/APIs/api";
import ServiceBoxConnect from "../../components/service_connected/Service_Box_Connect";
import "./service_connected.css";

interface OAuthConnectionDto {
  providerAccountId: string;
  providerId: string;
  isActive: boolean;
}

interface IService {
  id: string;
  name: string;
  displayName: string | null;
  description: string | null;
  iconUrl: string | null;
  websiteUrl: string | null;
  colour: string | null;
  requiresOAuth: boolean;
  providerId: string;
  oauthProvider: string | null;
  isActive?: boolean;
}

export default function ServicesBoxConnect() {
  const [services, setServices] = useState<IService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const servicesRes = await API.get("/service/all");
        const allServices: IService[] = servicesRes.data.result || [];

        const connectionsRes = await API.get("/auth/me/connection");
        const connections: OAuthConnectionDto[] = connectionsRes.data.result || [];

        const servicesWithStatus = allServices.map((service) => {
          const connected = connections.find(
            (conn) => conn.providerId === service.providerId
          );
          return { ...service, isActive: !! connected };
        });
        setServices(servicesWithStatus);
      } catch (err) {
        console.error("Error on fetching services :", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleConnect = async (service: IService) => {

    try {
      const res = await API.post("/auth/oauth/login", {
        provider: service.oauthProvider.toLowerCase(),
        redirectUrl: `https://tristen-unfalsified-aliyah.ngrok-free.dev/auth/${service.oauthProvider.toLowerCase()}/callback`,
      });

      const loginUrl = res.data.authUrl;

      if (loginUrl)
        window.location.href = loginUrl;
    } catch (err) {
      console.error("Error on OAuth connection :", err);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="service-connected-page">
      <h1 className="service-connected-title">Your connections</h1>
      <div className="service-connected-grid">
        {services.length > 0 ? (
          services.map((service) => (
            <ServiceBoxConnect
              key={service.id}
              title={service.name}
              displayTitle={service.displayName || service.name}
              providerId={service.providerId}
              isConnected={!!service.isActive}
              onConnect={() => handleConnect(service)}
            />
          ))
        ) : (
          <p>No services available.</p>
        )}
      </div>
    </div>
  );
}
