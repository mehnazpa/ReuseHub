
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Hero from "./components/Hero";
import ImpactStats from "./components/Impactstats";
import About from "./components/About";
import HowItWorks from "./components/Howitworks";
import Categories from "./components/Categories";
import CTA from "./components/CTA";

import Login from "./pages/Login";
import Register from "./pages/Register";
import IndividualRegistration from "./pages/IndividualRegistration";
import OrganizationRegistration from "./pages/OrganizationRegistration";
import AddDonation from "./pages/AddDonations";
import BrowseDonations from "./pages/BrowseDonations";
import IndividualDashboard from "./pages/IndividualDashboard";

import "./App.css";

function Home() {
  return (
    <>
      <Hero />
      <ImpactStats />
      <About />
      <HowItWorks />
      <Categories />
      <CTA />
    </>
  );
}

function AppContent() {
  const location = useLocation();

  const isDonorPage =
    location.pathname.startsWith("/donor") ||
    location.pathname === "/donations";

  return (
    <>
      {!isDonorPage && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/register/individual"
          element={<IndividualRegistration />}
        />

        <Route
          path="/register/organization"
          element={<OrganizationRegistration />}
        />

        <Route
          path="/donor/dashboard"
          element={<IndividualDashboard />}
        />

        <Route
          path="/donor/add-donation"
          element={<AddDonation />}
        />

        <Route
          path="/donations"
          element={<BrowseDonations />}
        />

        <Route
          path="/donor/browse-donations"
          element={<BrowseDonations />}
        />
      </Routes>

      {!isDonorPage && <Footer />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
