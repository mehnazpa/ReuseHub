
import { BrowserRouter, Routes, Route } from "react-router-dom";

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

function App() {
  return (
    <BrowserRouter>
      <Navbar />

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
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
