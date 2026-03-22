import { Link } from "react-router-dom"
import "./Navbar.css"
import {useAuth} from "../../utils/contexts/AuthContext.tsx";
// import {useEffect} from "react";
// import API from "../../utils/APIs/api.tsx";

function Navbar() {
    const { isLoggedIn } = useAuth();
  return (
    <nav className="navbar">
      <Link className="navbar_logo_home" to="/" aria-label="Go to home page">
        <div className="navbar_logo_home">AREA</div>
      </Link>
      {!isLoggedIn ? (
        <div className="links">
          <Link to="/services" aria-label="Explore services">Explore</Link>
          <Link to="/about" aria-label="Go to about page">About</Link>
        </div>
      ) : (
        <>
        <div className="links_loggedin">
          <Link to="/services" aria-label="Explore services">Explore</Link>
          <Link to="/my_applet" aria-label="Go to my applets">My Applets</Link>
          <Link to="/about" aria-label="Go to about page">About</Link>
        </div>
        </>
      )}
      {!isLoggedIn ? (
        <Link to="/login" className="navbarLoginButton" aria-label="Go to login page">
          Login
        </Link>
      ) : (
        <>
          <div className="buttons_loggedin">
            <Link to="/my_applet/applet_create" className="areaButton" aria-label="Create a new applet">
              Create
            </Link>
            <Link to="/Profile">
              <button className="Button_Logout" aria-label="Open profile page">Profile</button>
            </Link>
          </div>
        </>
      )}
    </nav>
  )
}

export default Navbar
