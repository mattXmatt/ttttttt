import { useState, useEffect } from "react";
import API from "../../utils/APIs/api";
import { SERVICES } from "../../utils/services";
import EventBox from "../../components/Event/Event_box";
import "./applet_create.css";


export interface EventDto {
  id: string;
  serviceId: string;
  name: string;
  displayName: string;
  description?: string | null;
  type: string;
  parametersSchema?: Record<string, any> | null;
  pollInterval?: number | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}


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


function EventConfigurationForm({
  schema,
  configData,
  onChange,
}: {
  schema: Record<string, any>;
  configData: Record<string, any>;
  onChange: (key: string, value: string) => void;
}) {

  return (
    <div className="event_config_form">
      <h2>Configure Event</h2>
      {Object.entries(schema).map(([key, param]) => (
        <div key={key} className="form_field">
          <label htmlFor={key}>
            {param.label || key} {param.required && "*"}
          </label>
          <input
            type="text"
            id={key}
            placeholder={param.placeholder || ""}
            value={configData[key] || ""}
            onChange={(e) => onChange(key, e.target.value)}
            className="applet_input"
            aria-label={param.label || key}
          />
          {param.description && <small>{param.description}</small>}
        </div>
      ))}
    </div>
  );
}


export default function EventCreate() {
  const [selectedSide, setSelectedSide] = useState<"if" | "then" | null>(null);
  const [selectedServiceIf, setSelectedServiceIf] = useState<string | null>(null);
  const [selectedServiceThen, setSelectedServiceThen] = useState<string | null>(null);
  const [selectedServiceIfId, setSelectedServiceIfId] = useState<string | null>(null);
  const [selectedServiceThenId, setSelectedServiceThenId] = useState<string | null>(null);
  const [selectedEventIf, setSelectedEventIf] = useState<EventDto | null>(null);
  const [selectedEventThen, setSelectedEventThen] = useState<EventDto | null>(null);

  const [triggerConfiguration, setTriggerConfiguration] = useState<Record<string, any>>({});
  const [actionConfiguration, setActionConfiguration] = useState<Record<string, any>>({});

  const [eventsIf, setEventsIf] = useState<EventDto[]>([]);
  const [eventsThen, setEventsThen] = useState<EventDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [appletName, setAppletName] = useState<string>("");
  const [appletDescription, setAppletDescription] = useState<string>("");
  const [userConnections, setUserConnections] = useState<OAuthConnectionDto[]>([]);
  const [allServices, setAllServices] = useState<IService[]>([]);

  const isUserConnected = userConnections.length > 0;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesRes, connectionsRes] = await Promise.all([
          API.get("/service/all"),
          API.get("/auth/me/connection"),
        ]);

        setAllServices(servicesRes.data.result || []);
        setUserConnections(connectionsRes.data.result || []);
      } catch (err) {
      }
    };
    fetchData();
  }, []);


  const handleSelectServiceIf = async (serviceName: string) => {
    console.log("handleSelectServiceIf called with:", serviceName);

    setSelectedServiceIf(serviceName);
    setSelectedEventIf(null);
    setTriggerConfiguration({});

    try {
      const service = allServices.find(
        (s) => s.name.toLowerCase() === serviceName.toLowerCase()
      );

      if (service) {
        setSelectedServiceIfId(service.id);
        const eventsRes = await API.get(`/event/service/${service.id}`);

        const triggerEvents = (eventsRes.data.result || []).filter(
          (event: EventDto) => event.type === "TRIGGER"
        );

        setEventsIf(triggerEvents);
      }
    } catch (err) {
    }
  };

  const handleSelectServiceThen = async (serviceName: string) => {

    setSelectedServiceThen(serviceName);
    setSelectedEventThen(null);
    setActionConfiguration({});

    try {
      const service = allServices.find(
        (s) => s.name.toLowerCase() === serviceName.toLowerCase()
      );

      if (service) {
        setSelectedServiceThenId(service.id);
        const eventsRes = await API.get(`/event/service/${service.id}`);

        const actionEvents = (eventsRes.data.result || []).filter(
          (event: EventDto) => event.type === "ACTION"
        );

        setEventsThen(actionEvents);
      }
    } catch (err) {
    }
  };

  const handleConfigurationChange = (type: "trigger" | "action", key: string, value: string) => {

    if (type === "trigger") setTriggerConfiguration((prev) => ({ ...prev, [key]: value }));
    else setActionConfiguration((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSide = (side: "if" | "then") => {
    setSelectedSide(selectedSide === side ? null : side);
  };

  // --- Create applet
  const handleCreateApplet = async () => {
    if (!selectedEventIf || !selectedEventThen) {
      setMessage("Please select an event IF and an event THEN");
      return;
    }

    if (!selectedServiceIfId || !selectedServiceThenId) {
      setMessage("Services not chosed yet");
      return;
    }

    if (!appletName) {
      setMessage("Please fill the name of the applet");
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const my_id = await API.get("/auth/me");

      const serviceIf = allServices.find((s) => s.id === selectedServiceIfId);
      const serviceThen = allServices.find((s) => s.id === selectedServiceThenId);

      if (!serviceIf || !serviceThen) {
        setMessage("Impossible to reach the the selected services");
        setLoading(false);
        return;
      }

      userConnections.forEach((c) => {
        const match = (c.providerId.toLowerCase() === (serviceIf.providerId || "").toLowerCase());
        console.log(`conn.providerId='${c.providerId}' vs serviceIf.name='${serviceIf.providerId}' -> match=${match}`);
      });

      userConnections.forEach((c) => {
        const match = (c.providerId.toLowerCase() === (serviceThen.providerId || "").toLowerCase());
        console.log(`conn.providerId='${c.providerId}' vs serviceThen.name='${serviceThen.providerId}' -> match=${match}`);
      });

      const triggerConn = userConnections.find(
        (conn) =>
          conn.providerId.toLowerCase() === (serviceIf?.providerId).toLowerCase()
      );

      const actionConn = userConnections.find(
        (conn) =>
          conn.providerId.toLowerCase() === (serviceThen?.providerId).toLowerCase()
      );

      if (!triggerConn || !actionConn) {
        setMessage("Please connect your account for the selected services");
        setLoading(false);
        return;
      }

      const payload = {
        name: appletName,
        userId: my_id.data.result.id,
        description: appletDescription || "",
        steps: [
          {
            type: "trigger",
            eventId: selectedEventIf.id,
            serviceId: selectedServiceIfId,
            connectionId: triggerConn?.id,
            execIndex: 0,
            configuration: triggerConfiguration,
            conditions: [],
            timing: { type: "immediate" },
          },
          {
            type: "action",
            eventId: selectedEventThen.id,
            serviceId: selectedServiceThenId,
            connectionId: actionConn?.id,
            execIndex: 1,
            configuration: actionConfiguration,
            conditions: [],
            timing: { type: "immediate" },
          },
        ],
        isPublic: true,
        isActive: true,
        requiredServices: [selectedServiceIfId, selectedServiceThenId],
        parameters: {},
      };

      const res = await API.post("/applet/create", payload);

      if (res.data.success) {
        setMessage("Applet created with success !");
        setSelectedServiceIf(null);
        setSelectedServiceThen(null);
        setSelectedEventIf(null);
        setSelectedEventThen(null);
        setEventsIf([]);
        setEventsThen([]);
        setAppletName("");
        setAppletDescription("");
        setTriggerConfiguration({});
        setActionConfiguration({});
      } else {
        setMessage("Erreur backend : " + JSON.stringify(res.data));
      }
    } catch (err: any) {
      setMessage("Network error of Backend error during the creation of the applet");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create_container">
      <h1 className="create_title">Create</h1>

      {!isUserConnected && (
        <p style={{ color: "red", fontWeight: "bold" }}>
          Vous n'êtes connecté à aucun service OAuth. Veuillez vous connecter avant de créer un applet.
        </p>
      )}

      <div className="applet_flow">
        <div className="applet_block">
          <div
            className={`if_this ${selectedSide === "if" ? "active" : ""}`}
            onClick={() => toggleSide("if")}
            role="button"
            tabIndex={0}
            aria-label="Open trigger service selection"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleSide("if");
              }
            }}
          >
            <span className="if_text">If This</span>
            {selectedServiceIf && <p className="selected_service">Service: {selectedServiceIf}</p>}

            {selectedEventIf && (
              <div className="selected_event_display">
                <p className="selected_event">{selectedEventIf.displayName || selectedEventIf.name}</p>
                <button
                  className="change_event_btn"
                  aria-label="Change trigger event"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEventIf(null);
                    setSelectedSide(null);
                    setTriggerConfiguration({});
                  }}
                >
                  Change Event
                </button>
              </div>
            )}
          </div>

          {selectedSide === "if" && (
            <div className="services_dropdown">
              <h3 style={{ color: "white" }}>Select a Service:</h3>
              {SERVICES.map((service) => (
                <div
                  key={service.name}
                  className="service_item"
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${service.name} for trigger`}
                  onClick={() => {
                    handleSelectServiceIf(service.name);
                    setSelectedSide(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectServiceIf(service.name);
                      setSelectedSide(null);
                    }
                  }}
                >
                  {service.name}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="applet_block">
          <div
            className={`then_that ${selectedSide === "then" ? "active" : ""}`}
            onClick={() => toggleSide("then")}
            role="button"
            tabIndex={0}
            aria-label="Open action service selection"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleSide("then");
              }
            }}
          >
            <span className="then_text">Then That</span>
            {selectedServiceThen && <p className="selected_service">Service: {selectedServiceThen}</p>}

            {selectedEventThen && (
              <div className="selected_event_display">
                <p className="selected_event">{selectedEventThen.displayName || selectedEventThen.name}</p>
                <button
                  className="change_event_btn"
                  aria-label="Change action event"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEventThen(null);
                    setActionConfiguration({});
                    setSelectedSide(null);
                  }}
                >
                  Change Event
                </button>
              </div>
            )}
          </div>

          {selectedSide === "then" && (
            <div className="services_dropdown">
              <h2 style={{ color: "white" }}>Select a Service:</h2>
              {SERVICES.map((service) => (
                <div
                  key={service.name}
                  className="service_item"
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${service.name} for action`}
                  onClick={() => {
                    handleSelectServiceThen(service.name);
                    setSelectedSide(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectServiceThen(service.name);
                      setSelectedSide(null);
                    }
                  }}
                >
                  {service.name}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="event_selection_area">
        {selectedServiceIf && !selectedEventIf && (
          <div className="events_grid">
            <h2>Trigger Events for {selectedServiceIf}:</h2>
            {eventsIf.length > 0 ? (
              eventsIf.map((event: EventDto) => (
                <div
                  key={event.id}
                  className={`event_box_wrapper ${selectedEventIf?.id === event.id ? "selected_event_box" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select trigger event ${event.displayName || event.name}`}
                  onClick={() => {
                    console.log("🎯 Trigger event clicked:", event);
                    setSelectedEventIf(event);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedEventIf(event);
                    }
                  }}
                >
                  <EventBox title={event.displayName || event.name} />
                </div>
              ))
            ) : (
              <p style={{ color: "white" }}>No trigger events available</p>
            )}
          </div>
        )}

        {(() => {
          const shouldRender = selectedEventIf && selectedEventIf.parametersSchema;
          return null;
        })()}

        {selectedEventIf && selectedEventIf.parametersSchema && (
          <EventConfigurationForm
            schema={selectedEventIf.parametersSchema}
            configData={triggerConfiguration}
            onChange={(key, value) => handleConfigurationChange("trigger", key, value)}
          />
        )}

        {/* Action Events */}
        {selectedServiceThen && !selectedEventThen && (
          <div className="events_grid">
            <h2>Action Events for {selectedServiceThen}:</h2>
            {eventsThen.length > 0 ? (
              eventsThen.map((event: EventDto) => (
                <div
                  key={event.id}
                  className={`event_box_wrapper ${selectedEventThen?.id === event.id ? "selected_event_box" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select action event ${event.displayName || event.name}`}
                  onClick={() => {
                    setSelectedEventThen(event);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedEventThen(event);
                    }
                  }}
                >
                  <EventBox title={event.displayName || event.name} />
                </div>
              ))
            ) : (
              <p style={{ color: "white" }}>No action events available</p>
            )}
          </div>
        )}

        {selectedEventThen && selectedEventThen.parametersSchema && (
          <EventConfigurationForm
            schema={selectedEventThen.parametersSchema}
            configData={actionConfiguration}
            onChange={(key, value) => handleConfigurationChange("action", key, value)}
          />
        )}
      </div>

      <div className="applet_form_container">
        <input
          type="text"
          placeholder="Applet Name"
          value={appletName}
          onChange={(e) => setAppletName(e.target.value)}
          className="applet_input"
          aria-label="Applet name"
        />
        <input
          type="text"
          placeholder="Applet Description"
          value={appletDescription}
          onChange={(e) => setAppletDescription(e.target.value)}
          className="applet_input"
          aria-label="Applet description"
        />
        <button
          className="create_applet_button"
          onClick={handleCreateApplet}
          aria-label="Create applet"
          disabled={loading || !selectedEventIf || !selectedEventThen || !isUserConnected}
        >
          {loading ? "Creating..." : "Create Applet"}
        </button>
        {message && <p style={{ color: "black", marginTop: "8px" }}>{message}</p>}
      </div>
    </div>
  );
}
