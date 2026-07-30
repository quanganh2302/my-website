import React from "react";
import { Route, BrowserRouter, Routes } from "react-router-dom";
import { Home, About, Contact, Project, Rubik, Room } from "./pages/index.js";
import Navbar from "@/components/Navbar.jsx";
import Main from "@/pages/Main.jsx";
import NotFound from "@/pages/NotFound.jsx";
import NexusLab from "@/labs/nexus/NexusLab.jsx";
import { Toaster } from "@/components/ui/toaster.jsx";
import { LanguageProvider } from "@/i18n/LanguageContext.jsx";

const App = () => {
  return (
    <LanguageProvider>
    <main>
      <Toaster />
      <BrowserRouter>
        <React.Fragment>
          {/* <Navbar /> */}
          <Routes>
            <Route path="/pallettown" element={<Home />} />
            <Route path="/" element={<Main />} />
            <Route path="/nexus-lab" element={<NexusLab />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/project" element={<Project />} />
            <Route path="/rubik" element={<Rubik />} />
            <Route path="/main" element={<Main />} />
            <Route path="/room" element={<Room />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </React.Fragment>
      </BrowserRouter>
    </main>
    </LanguageProvider>
  );
};

export default App;
