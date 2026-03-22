// import { Link } from "react-router-dom"
// import "./my_applet.css"
// import Appletbox from "../../components/Applet/Applet_box"

// export default function My_applet() {
//   return (
//     <div>
//       <div className="my_applet_title">
//         <h3>Start connecting your world</h3>
//       </div>
//       <div className="my_applet_grid">
//         {/* switch with the real applets we created */}
//         <Appletbox
//             title="Quickly create events in a Google Calendar"
//             service="Google"
//             color="#4285F4"
//             link="/area_google"
//           />
//           <Appletbox
//             title="Get the weather forecast every day at 7:00 AM"
//             service="Weather Underground"
//             color="#222"
//             link="/area_weather"
//           />
//           <Appletbox
//             title="Update your Android wallpaper with NASA’s image of the day"
//             service="IFTTT"
//             color="#2d1b52"
//             link="/area_nasa"
//           />
//       </div>
//       <div className="applet_create">
//         <Link to="/my_applet/applet_create">
//             <button>Create your own</button>
//         </Link>
//       </div>
//     </div>
//   )
// }
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../utils/APIs/api";
import "./my_applet.css";
import Appletbox from "../../components/Applet/Applet_box";


interface AppletStepDto {
  type: "trigger" | "action";
  eventId: string;
  serviceId: string;
  execIndex: number;
}

interface ParameterDto {
  [key: string]: any;
  type: "string" | "number" | "boolean" | "date" | "select" | "json";
  label: string;
  description?: string;
  required?: boolean;
  default?: string | number | boolean | null;
}

interface AppletDto {
  id: string;
  name: string;
  userId: number | null;
  description: string | null;
  category: string | null;
  tags: string[];
  author: string | null;
  isPublic: boolean;
  isActive: boolean;
  requiredServices: { name: string }[];
  steps: AppletStepDto[];
  parameters: Record<string, ParameterDto> | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export default function My_applet() {
  const [applets, setApplets] = useState<AppletDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserApplets = async () => {
      try {
        setError(null);

        const response = await API.get("/applet/user");
        setApplets(response.data?.result || []);
        
      } catch (err) {
        console.error("Error fetching user applets:", err);
        setError("Failed to load applets.");
        setApplets([]);
      }
    };

    fetchUserApplets();
  }, []);

  return (
    <div>
      <div className="my_applet_title">
        <h2>Start connecting your world</h2>
      </div>

      <div className="my_applet_grid">
        {error ? (
          <p style={{ color: "red" }}>{error}</p>
        ) : applets.length > 0 ? (
          applets.map((applet) => (
            <Appletbox
              key={applet.id}
              id={applet.id}
              title={applet.name}
              // service={applet.category || "Unknown"}
              // color="#555"
              // link={`/applet/${applet.id}`}
            />
          ))
        ) : (
          <p>You don't have any applets yet.</p>
        )}
      </div>

      <div className="applet_create">
        <Link to="/my_applet/applet_create">
          <button aria-label="Create a new applet">Create your own</button>
        </Link>
      </div>
    </div>
  );
}
