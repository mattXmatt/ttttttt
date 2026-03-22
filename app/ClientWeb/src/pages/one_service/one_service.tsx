import { useParams, Link } from "react-router-dom";
import { SERVICES } from "../../utils/services";
import "./one_service.css";
import { useEffect, useState } from "react";
import API from "../../utils/APIs/api";
import AppletBox from "../../components/Applet/Applet_box";

export default function ServicePage() {
  const { name } = useParams<{ name: string }>();
  const service = SERVICES.find(
    (s) => s.name.toLowerCase() === name?.toLowerCase()
  );

  const [areas, setAreas] = useState<any[]>([]);
  const [isAreaListEmpty, setAreaListEmpty] = useState<boolean>(false);

  useEffect(() => {
    const getAreas = async () => {
      if (!service) return;
      try {
        const response = await API.get("/applet/all");
        const allApplets = response.data.result || [];
        const relatedApplets = allApplets.filter((applet: any) => 
          applet.requiredServices?.some(
            (s: any) => s?.name?.toLowerCase() === service.name.toLowerCase()
          )
        );
        setAreas(relatedApplets);
        setAreaListEmpty(relatedApplets.length === 0);
      } catch (err) {
        console.error("Erreur lors du fetch des applets :", err);
        setAreas([]);
        setAreaListEmpty(true);
      }
    };
    getAreas();
  }, [service]);

  if (!service) {
    return <div>Service {name} introuvable.</div>;
  }

  return (
    <div>
      <div
        className="one_service_page"
        style={{ backgroundColor: service.color }}
      >
        <div className="one_service_header">
          <Link to="/Services" className="one_service_btn back_btn">← Back</Link>
        </div>

        <div className="one_service_content">
          <img src={`../${service.image}`} alt={service.name} className="one_service_logo" />
          <h1 className="one_service_title">
            Automate your {service.name} integrations
          </h1>
          <p className="one_service_description">
            Connect {service.name} with various services to automate your online
            interactions. Whether it’s sharing content or sending notifications,
            integrating {service.name} with your workflows makes everything easier.
          </p>
        </div>
      </div>

      <div className="service_page_areas_grid">
        {isAreaListEmpty ? (
          <p className="no_services">Aucune applet disponible pour ce service</p>
        ) : (
          areas.map((applet) => <AppletBox id={applet?.id} title={applet?.name} />)
        )}
      </div>
    </div>
  );
}
