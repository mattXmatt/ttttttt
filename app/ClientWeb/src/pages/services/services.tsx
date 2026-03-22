import { useEffect, useState } from "react";
import { Link } from "react-router-dom"
import API from "../../utils/APIs/api";
import "./services.css";
import ServiceBox from "../../components/Service/Service_Box/Service_Box";
import InputBar from "../../components/InputBar/InputBar";

// ce serait bien d'ajouter la barre de suggestions par rapport à ce qu'on a mis dans la barre de recherche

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
    isActive: boolean;
    createdAt: Date;
}

export default function Services() {
    // const navigate = useNavigate();
    // const {isLoggedIn} = useAuth();
    const [services, setServices] = useState<IService[]>([]);
    const [isServiceListEmpty, setServiceListEmpty] = useState<boolean>(true);
    // const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const getServices = async () => {
          try {
              const service = await API.get("/service/all");
              const currentServices = service.data.result || [];
              setServices(currentServices);
              setServiceListEmpty(service.data.result.length === 0);
          } catch (err) {
            console.error("Erreur lors du fetch services :", err);
            setServices([]);
          }
        };
        getServices().then();
    }, []);
  // const filteredServices = services.filter(service =>
  //   service.title.toLowerCase().includes(searchTerm.toLowerCase())
  // );

  return (
    // {isLoggedIn ? (
        <div className="services_container">
          <h1 className="services_title">Explore</h1>

          <div className="services_area_choice">
            <p className="choice_services">Services</p>
            <Link to="/Areas" className="choice_areas">Applets</Link>
          </div>
          <InputBar/>
          {/* <div className="page_services_grid">
            {filteredServices.map(service => (
              <div
                key={service.id}
                className={`service_card bg-${service.color}`}
              >
                <p className="service_serviceName">{service.serviceName}</p>
              </div>
            ))}
          </div> */}
          <div className="page_services_grid">
            {!isServiceListEmpty && services.map((service) => (
              <ServiceBox
                key={service.id}
                title={service.name}
                displayTitle={service.displayName}
                providerId={service.providerId}
              />
            ))}
          </div>
        </div>
    // ):(
        // navigate("/login");
    // )}
  );
}
