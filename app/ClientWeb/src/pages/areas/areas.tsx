import { useEffect, useState } from "react";
import { Link } from "react-router-dom"
// import { useNavigate } from "react-router-dom";
import API from "../../utils/APIs/api";
import "./areas.css";
import AppletBox from "../../components/Applet/Applet_box";

// ce serait bien d'ajouter la barre de suggestions par rapport à ce qu'on a mis dans la barre de recherche

// interface IArea {
//   id: number;
//   areaName: string;
//   color: string;
// }

export default function Areas() {
    // const navigate = useNavigate();
//   const {isLoggedIn} = useAuth();
    const [areas, setAreas] = useState<any[]>([]);
    const [isAreaListEmpty, setAreaListEmpty] = useState<boolean>(false);
//   const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
      const getAreas = async () => {
          try {
              console.log("Get Areas");
              const area = await API.get("/prebuilt");
              console.log("area \n", area.data.applets);
              if (area.data.applets.result) {
                  console.log('data found ', area.data.applets);
                  setAreas(area.data.applets.result);
              } else {
                  console.log('data not found ', area.data.applets);
                  setAreas([]);
              }
              setAreaListEmpty(area.data.applets.result.length === 0);
              console.log("areas ", area.data.applets);
              console.log(isAreaListEmpty);
          } catch (err) {
              console.error("Erreur lors du fetch services :", err);
              setAreas([]);
          }
      };
    getAreas();
    }, []);

  return (
    // {isLoggedIn ? (
        <div className="areas_container">
          <h1 className="areas_title">Explore</h1>

          <div className="services_area_choice">
            <Link to="/Services" className="choice_areas">Services</Link>
            <p className="choice_services">Applets</p>
          </div>
          <div className="areas_search">
            <input
              type="text"
              placeholder="Search Applets or Areas"
              className="areas_searchInput"
              aria-label="Search applets or areas"
            //   value={searchTerm}
            //   onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {/* <div className="page_areas_grid">
            {filteredareas.map(area => (
              <div
                key={area.id}
                className={`area_card bg-${area.color}`}
              >
                <p className="area_title">{area.areaName}</p>
              </div>
            ))}
          </div> */}
          <div className="page_areas_grid">
        {!isAreaListEmpty && areas.map((area) => (
          <AppletBox title={area.name} id={area.id} />
        ))}
      </div>
        </div>
    // ):(
        // navigate("/login");
    // )}
  );
}
