import { useState, useEffect } from "react";
import "./one_applet.css";
import { SERVICES } from "../../utils/services";
import API from "../../utils/APIs/api";
import { useLocation } from "react-router-dom";

interface OAuthConnectionDto {
  id: string;
  providerAccountId: string;
  providerId: string;
  serviceId: string;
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
  providerId: string;
  requiresOAuth: boolean;
  oauthProvider: string | null;
}

export default function AppletPage() {
  const location = useLocation();
  const { id } = location.state || {};

  const [area, setAreas] = useState<any>(null);
  const [activationMessage, setActivationMessage] = useState<string>("");
  const [config, setConfig] = useState<any>({});
  const [connectionMessage, setConnectionMessage] = useState<string>("");
  const [userConnections, setUserConnections] = useState<OAuthConnectionDto[]>([]);
  const [allServices, setAllServices] = useState<IService[]>([]);
  const [isActive, setIsActive] = useState<boolean>(true);

  useEffect(() => {
    const getAreas = async () => {
      try {
        const get_area = await API.get(`/applet/${id}`);
        if (get_area.data.result) {
          setAreas(get_area.data.result);

          if (get_area.data.result.configurationTemplate) {
            const initialConfig: any = {};
            Object.entries(get_area.data.result.configurationTemplate).forEach(
              ([key]: [string, any]) => {
                initialConfig[key] = "";
              }
            );
            setConfig(initialConfig);
          }
          setIsActive(get_area.data.result.isActive); // Synchronise l'état initial
        } else {
          setAreas(null);
        }
      } catch (err) {
        console.error("applet error:", err);
        setAreas(null);
      }
    };

    if (id) getAreas();
  }, [id]);

  const requiredServiceNames =
    area?.requiredServices?.map((s: any) =>
      typeof s === "string" ? s : s.name
    ) || [];

  const requiredServices = requiredServiceNames
    .map((name: string) =>
      SERVICES.find(
        (s) => s?.name?.toLowerCase() === name.toLowerCase()
      )
    )
    .filter((s: any) => s);

  const handleConfigChange = (key: string, value: string) => {
    setConfig((prev: any) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleActivate = async () => {
    try {
      await handleConnect();

      if (connectionMessage === "You are connected") {
        const my_id = await API.get("/auth/me");

        const payload = {
          name: area?.name,
          id: area?.id,
          userId: my_id.data.result.id,
          description: area?.description || "",
          steps:
            area?.steps?.map((step: any, index: number) => ({
              type: step.type,
              eventId: step.eventId,
              serviceId: step.serviceId,
              connectionId: step.connectionId,
              execIndex: index,
              configuration: step.configuration || {},
              conditions: step.conditions || [],
              timing: step.timing || { type: "immediate" }
            })) || [],
          isPublic: area?.isPublic || true,
          isActive: isActive,
          requiredServices: requiredServices.map((s: any) => s.id),
          parameters: config
        };

        const createRes = await API.post("/applet/create", payload);

        if (createRes.data.success) {
          setActivationMessage(
            isActive
              ? "Applet activated successfully!"
              : "Applet created but inactive"
          );
        } else {
          setActivationMessage(
            `Error: ${createRes.data.message || "Unknown error"}`
          );
        }
      } else {
        setActivationMessage(connectionMessage);
      }
    } catch (apiError: any) {
      console.error("API error:", apiError);
      setActivationMessage(
        `Error: ${
          apiError.response?.data?.message || apiError.message
        }`
      );
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appletRes, servicesRes, connectionsRes] = await Promise.all([
          API.get(`/applet/${id}`),
          API.get("/service/all"),
          API.get("/auth/me/connection")
        ]);

        setAreas(appletRes.data.result || null);
        setAllServices(servicesRes.data.result || []);
        setUserConnections(connectionsRes.data.result || []);
        if (appletRes.data.result) {
          setIsActive(appletRes.data.result.isActive); // Synchronise l'état initial
        }
      } catch (err) {
        setAreas(null);
      }
    };

    if (id) fetchData();
  }, [id]);

  const handleConnect = async () => {
    try {
      if (!area?.requiredServices || area.requiredServices.length === 0) {
        setConnectionMessage("No services required for this applet.");
        return;
      }

      const missingConnections: string[] = [];

      for (const requiredServiceId of area.requiredServices) {
        const service = allServices.find((s) => s.id === requiredServiceId);

        if (!service) continue;

        const isConnected = userConnections.some(
          (conn) =>
            conn.providerId.toLowerCase() ===
            service.providerId.toLowerCase()
        );

        if (!isConnected) {
          missingConnections.push(service.displayName || service.name);
        }
      }

      if (missingConnections.length === 0) {
        setConnectionMessage("You are connected");
      } else {
        setConnectionMessage("You need to connect");
      }
    } catch {
      setConnectionMessage("Error during checking connection.");
    }
  };

  // Met à jour isActive côté serveur via la route POST /applet/:id/update
  const handleToggleActive = async () => {
    if (!area?.id) return;
    try {
      const newIsActive = !isActive;
      await API.post(`/applet/${area.id}/update`, { isActive: newIsActive });
      setIsActive(newIsActive);
      setAreas({ ...area, isActive: newIsActive });
      setActivationMessage(
        newIsActive ? "Applet activé !" : "Applet désactivé !"
      );
    } catch (err) {
      setActivationMessage("Erreur lors du changement d'état.");
    }
  };
  const firstServiceRaw = area?.requiredServices?.[0];
  const firstServiceId = typeof firstServiceRaw === "string" ? firstServiceRaw : firstServiceRaw?.id;
  const firstServiceFromAPI = allServices.find((s) => s.id === firstServiceId);
  const serviceInfo = SERVICES.find(
    (s) =>
      s.name.toLowerCase() ===
      (firstServiceFromAPI?.name || "").toLowerCase()
  );

  return (
    <div className="applet_page">
      <div
        className="applet_header"
        style={{ backgroundColor: serviceInfo?.color || "#ccc" }}
      >
        <div className="applet_info">
          <img
            src={`../${serviceInfo?.image}`}
            className="applet_logo"
            alt="Applet logo"
          />
          <h1 className="applet_title">{area?.name}</h1>
          <p className="applet_author">by {area?.author}</p>
        </div>
      </div>

      <div className="applet_body">
        <div className="applet_description">
          <h3>Description</h3>
          <p>{area?.description}</p>
        </div>

        <button className="activate_btn" onClick={handleActivate} aria-label="Create this applet">
          Create Applet
        </button>

        <button
          className="activate_btn"
          onClick={handleToggleActive}
          aria-label={isActive ? "Deactivate this applet" : "Activate this applet"}
          style={{
            backgroundColor: isActive ? "#d9534f" : "#5cb85c",
            marginTop: "10px",
            marginLeft: "40px"
          }}
        >
          {isActive ? "Deactivate Applet" : "Activate Applet"}
        </button>

        {activationMessage && (
          <p className="connection_message">{activationMessage}</p>
        )}
      </div>
    </div>
  );
}