import "@fontsource-variable/anek-bangla";
import "@fontsource-variable/anek-latin";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import Layout, { RequireUser } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import Account from "./pages/Account";
import { ForgotPassword, Login, Register, ResetPassword, VerifyEmail } from "./pages/Auth";
import Book from "./pages/Book";
import Host from "./pages/Host";
import Home from "./pages/Home";
import Hotel from "./pages/Hotel";
import Results from "./pages/Results";
import Trip from "./pages/Trip";
import Trips from "./pages/Trips";
import { Crash, NotFound, PhotoCredits } from "./pages/Other";

// Few visitors open these two, so their code loads on demand.
const page = (load) => async () => ({ Component: (await load()).default });

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <Crash />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/hotels", element: <Results /> },
      { path: "/hotels/:id", element: <Hotel /> },
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/verify-email", element: <VerifyEmail /> },
      { path: "/forgot-password", element: <ForgotPassword /> },
      { path: "/reset-password", element: <ResetPassword /> },
      { path: "/photo-credits", element: <PhotoCredits /> },
      {
        element: <RequireUser />,
        children: [
          { path: "/book/:id", element: <Book /> },
          { path: "/trips", element: <Trips /> },
          { path: "/trips/:id", element: <Trip /> },
          { path: "/host", element: <Host /> },
          { path: "/host/:id", lazy: page(() => import("./pages/HostProperty")) },
          { path: "/account", element: <Account /> },
        ],
      },
      { element: <RequireUser admin />, children: [{ path: "/admin/:tab?", lazy: page(() => import("./pages/Admin")) }] },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>
);
