import { Link } from "react-router-dom"
import "./homepage.css"
import Appletbox from "../../components/Applet/Applet_box"
import { useEffect, useState } from "react";
import API from "../../utils/APIs/api";
import Home_ServiceBox from "../../components/Service/Homepage/home_service_box"

function Home() {
  const [areas, setAreas] = useState<any[]>([]);
  const [isAreaListEmpty, setAreaListEmpty] = useState<boolean>(false);

  useEffect(() => {
    const getAreas = async () => {
        try {
            // console.log("Get Areas");
            const area = await API.get("/applet/all");
            console.log("area \n", area.data.result);
            if (area.data.result) {
              // console.log('data found ', area.data);
              setAreas(area.data.result);
              console.log(areas[0]?.name);
            } else {
                // console.log('data not found ', area.data);
                setAreas([]);
            }
            setAreaListEmpty(area.data.result.length === 0);
            // console.log("areas ", area.data.applets);
            // console.log(isAreaListEmpty);
        } catch (err) {
            console.error("Erreur lors du fetch services :", err);
            setAreas([]);
        }
    };
  getAreas();
  }, []);

  return (
    <div>
      <div className="Homepage_title">
       <div className="image_container">
        <img src="images/back.png" alt="Background" className="images_back_image" />
        <div className="Hommepage_text">
          <h3 className="Homepage_title_1">Automation for</h3>
          <h3 className="Homepage_title_2">business and home</h3>
        </div>
      </div>

      </div>
      <div className="applets_section">
        <h1>Get started with any Applet</h1>
        <div className="applets_grid">
          {areas.length > 0 && (
            <Appletbox
              title={areas[0]?.name}
              id={areas[0]?.id}
            />
          )}
          {/* <Appletbox
            title={areas[0]?.name}
            id={areas[0]?.id}
          />
          <Appletbox
            title={areas[0]?.title}
            id={areas[0]?.id}
          />
          <Appletbox
            title={areas[0]?.title}
            id={areas[0]?.id}
          />
          <Appletbox
            title={areas[0]?.title}
            id={areas[0]?.id} */}
          {/* /> */}
        </div>
        <h1>... Or choose from 10+ services</h1>
        <div className="home_services_grid">
          <Home_ServiceBox
            title="Spotify"
          />
          <Home_ServiceBox
            title="Google"
          />
          <Home_ServiceBox
            title="Discord"
          />
          <Home_ServiceBox
            title="Github"
          />
          <Home_ServiceBox
            title="Twitch"
          />
        </div>
        <div className="Explore_all">
          <Link to="Services">
            <button aria-label="Explore all services">Explore all</button>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Home

