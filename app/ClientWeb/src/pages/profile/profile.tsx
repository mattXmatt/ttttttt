import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../utils/APIs/api";
import { useAuth } from "../../utils/contexts/AuthContext";
import "./profile.css";

export default function ProfilePage() {
  const [modeDegrade, setModeDegrade] = useState(false);
  const [modeSombre, setModeSombre] = useState(false);
  const [modeDyslexique, setModeDyslexique] = useState(false);
  const [userInfo, setUserInfo] = useState<{ email?: string; username?: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { logOut } = useAuth();

  useEffect(() => {
    const getUserInfo = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await API.get("/auth/me");
        const data = response.data?.result || response.data;
        setUserInfo({
          email: data.email,
          username: data.name,
        });
      } catch (err) {
        console.error("Error on getProfile :", err);
        setError("Error Load info");
        setUserInfo({});
      } finally {
        setLoading(false);
      }
    };

    getUserInfo();
  }, []);

  // Charger les préférences au démarrage
  useEffect(() => {
    const savedDyslexique = localStorage.getItem("dyslexique") === "true";
    const savedSombre = localStorage.getItem("sombre") === "true";

    setModeDyslexique(savedDyslexique);
    setModeSombre(savedSombre);

    document.body.classList.toggle("dyslexique", savedDyslexique);
    document.body.classList.toggle("dark", savedSombre);
  }, []);

  // Basculer police dyslexique
  const toggleDyslexique = () => {
    setModeDyslexique(prev => {
      const newValue = !prev;
      document.body.classList.toggle("dyslexique", newValue);
      localStorage.setItem("dyslexique", newValue);
      return newValue;
    });
  };

  // Basculer mode sombre
  const toggleSombre = () => {
    setModeSombre(prev => {
      const newValue = !prev;
      document.body.classList.toggle("dark", newValue);
      localStorage.setItem("sombre", newValue);
      return newValue;
    });
  };

  return (
    <div className="profile_page">
      <div className="profile_info">
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p style={{ color: "red" }}>{error}</p>
        ) : (
          <>
            <p>Your information:</p>
            <p>Mail : {userInfo.email || "Non disponible"}</p>
            <p>Name : {userInfo.username || "Non disponible"}</p>
          </>
        )}
      </div>

      <div className="button_oatuh">
        <Link className="link_oauth" to="/ServiceConnected" aria-label="Open connected services">
          All connection
        </Link>
      </div>

      <div className="profile_header">
        <Link to="/">
          <button className="logout_btn" onClick={logOut} aria-label="Log out from account">Log out</button>
        </Link>
      </div>

      <div className="settings">
        <div className="setting">
          <span>Mode Dégradé</span>
          <label className="switch">
            <input
              type="checkbox"
              checked={modeDegrade}
              onChange={() => setModeDegrade(!modeDegrade)}
              aria-label="Toggle degraded mode"
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="setting">
          <span>Mode Sombre</span>
          <label className="switch">
            <input
              type="checkbox"
              checked={modeSombre}
              onChange={toggleSombre}
              aria-label="Toggle dark mode"
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="setting">
          <span>Police pour dyslexiques</span>
          <label className="switch">
            <input
              type="checkbox"
              checked={modeDyslexique}
              onChange={toggleDyslexique}
              aria-label="Toggle dyslexic font"
            />
            <span className="slider round"></span>
          </label>
        </div>
      </div>
    </div>
  );
}
