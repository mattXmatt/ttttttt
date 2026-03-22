import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../utils/contexts/AuthContext";
import API from "../../utils/APIs/api";
import { SERVICES } from "../../utils/services";
import "./Applet_box.css";


export type AppletBoxProps = {
    title: string;
    id: string;
}

export default function AppletBox({ title, id } : AppletBoxProps) {
    const { isLoggedIn } = useAuth();
    const [area, setArea] = useState<any>(null);
    const navigate = useNavigate();

  useEffect(() => {
    const getAreas = async () => {
        try {
            const get_area = await API.get(`/applet/${id}`);
            if (get_area.data.result) {
                setArea(get_area.data.result);
            } else {
                setArea(null);
            }
        } catch (err) {
            setArea(null);
        }
    };
    if (id) getAreas();
  }, [id]);

  const normalize = (value: string) => value.trim().toLowerCase();
  const getStepPriority = (type: string | undefined) => {
    const normalizedType = (type ?? "").toLowerCase();
    if (normalizedType === "trigger") return 0;
    if (normalizedType === "action") return 1;
    return 2;
  };

  const orderedStepServiceIds: string[] = area?.steps
    ? [...area.steps]
        .sort((a: any, b: any) => {
          const typeDiff = getStepPriority(a?.type) - getStepPriority(b?.type);
          if (typeDiff !== 0) return typeDiff;
          return (a?.execIndex ?? 0) - (b?.execIndex ?? 0);
        })
        .map((step: any) => step?.serviceId)
        .filter((serviceId: any): serviceId is string => typeof serviceId === "string" && serviceId.length > 0)
    : [];

  const requiredServiceEntries: { id: string; name: string }[] = area?.requiredServices
    ? area.requiredServices
        .map((service: any) => {
          if (typeof service === "string") {
            return { id: service, name: service };
          }
          return {
            id: (service?.id ?? service?.name ?? "").toString(),
            name: (service?.name ?? service?.displayName ?? "").toString(),
          };
        })
        .filter((service: { id: string; name: string }) => service.name.length > 0)
    : [];

  const getOrderIndex = (service: { id: string; name: string }) => {
    const byIdIndex = orderedStepServiceIds.findIndex(
      (value) => normalize(value) === normalize(service.id)
    );
    if (byIdIndex !== -1) return byIdIndex;

    const byNameIndex = orderedStepServiceIds.findIndex(
      (value) => normalize(value) === normalize(service.name)
    );
    if (byNameIndex !== -1) return byNameIndex;

    return Number.MAX_SAFE_INTEGER;
  };

  const requiredServiceNames = [...requiredServiceEntries]
    .sort((a, b) => getOrderIndex(a) - getOrderIndex(b))
    .map((service) => service.name);

  const requiredServices = requiredServiceNames
    .map((name: string) => 
      SERVICES.find((s) => s?.name?.toLowerCase() === name.toLowerCase())
    )
    .filter((s: any) => s); // Filtre les services non trouvés

    const handleClick = (e: React.MouseEvent) => {
        if (!isLoggedIn) {
        e.preventDefault();
        navigate("/Login");
        }
    };

    return (
        <Link
          to={`/Areas/${title}`}
          state={{id}}
          className="applet_box"
          style={{ backgroundColor: requiredServices[0]?.color }}
          onClick={handleClick}
          aria-label={`Open applet ${title}`}
        >
            <div className="applet_logos">
              {requiredServices.map((service: any) => (
                <img 
                  key={service.name}
                  src={`/${service?.image}`} 
                  className="applet_image" 
                  alt={service?.name}
                />
              ))}
            </div>
            <h2 className="applet_title">{title}</h2>
            <p className="applet_service_position">{requiredServices.map((s: any) => s.name).join(', ')}</p>
            <p>By {area?.author}</p>
        </Link>
    );
}
