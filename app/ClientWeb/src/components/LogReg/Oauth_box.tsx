// import { Link } from "react-router-dom";
import "./Oauth_box.css";


export type LogRegOauth_BoxProps = {
    title: string;
    logo: string;
    LoginUrl: string;
}

export default function Oauth_Box({ title, logo, LoginUrl } : LogRegOauth_BoxProps) {
  return (
    // <Link to="">
      <a
        className="oauthBtn"
        href={LoginUrl}
        aria-label={`Sign in with ${title}`}
      >
        <img className="logooauth" src={logo} alt={title} />
      </a>
    // </Link>
  );
}