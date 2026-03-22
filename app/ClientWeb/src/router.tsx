import { createBrowserRouter, Outlet } from "react-router"
import Navbar from "./components/Navbar/Navbar"
import Footer from "./components/Footer/Footer"
import HomePage from "./pages/homepage/homepage";
import Login from "./pages/login/login";
import Register from "./pages/register/register";
import Services from "./pages/services/services";
import About from "./pages/about/about";
import Areas from "./pages/areas/areas";
import My_applet from "./pages/my_applet/my_applet";
import Applet_create from "./pages/applet_create/applet_create";
import ScrollToTop from "./components/ScrollToTop/ScrollToTop";
import AppletPage from "./pages/one_applet/one_applet";
import ServicePage from "./pages/one_service/one_service";
import ProfilePage from "./pages/profile/profile";
import AuthCallback from "./pages/authCallback/authCallback.tsx";
import ServicesBoxConnect from "./pages/service_connected/service_connected.tsx";

function Layout() {
    return (
        <div>
            <ScrollToTop />
            <header>
                <Navbar />
            </header>
            <main>
                <Outlet />
            </main>
            <footer>
                <Footer />
            </footer>
        </div>
    );
}

const router = createBrowserRouter([
    {
        path: "/",
        element: <Layout />,
        children: [
            { index: true, element: <HomePage /> },
            {
                path: "Services",
                children: [
                    { index: true, element: <Services />},
                    { path: ":name", element: <ServicePage />},
                ]
            },
            {
                path: "Areas",
                children: [
                    { index: true, element: <Areas />},
                    { path: ":name", element: <AppletPage />},
                ]
            },
            {
                path: "my_applet",
                children: [
                    { index: true, element: <My_applet />},
                    { path: "applet_create", element: <Applet_create />},
                ]
            },
            {
                path: "about",
                children: [
                    { index: true, element: <About />},
                ]
            },
            {
                path: "login",
                children: [
                    { index: true, element: <Login/>, },
                ]
            },
            {
                path: "register",
                children: [
                    { index: true, element: <Register/>, },
                ]
            },
            {
                path: "Profile",
                children: [
                    { index: true, element: <ProfilePage/>, },
                ]
            },
            {
                path: "ServiceConnected",
                children: [
                    { index: true, element: <ServicesBoxConnect/>, },
                ]
            },
            {
                path: "auth/callback",
                element: <AuthCallback/>
            },
        ]
    }
])

export default router
