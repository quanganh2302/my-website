import React from "react";
import "../components/main/main-theme.css";
import MainNavBar from "../components/main/MainNavBar";
import MainHero from "../components/main/MainHero";
import MainLogos from "../components/main/MainLogos";
import MainFeature1 from "../components/main/MainFeature1";
import MainFeature2 from "../components/main/MainFeature2";
import MainChatbots from "../components/main/MainChatbots";
import MainConversation from "../components/main/MainConversation";
import MainTestimonials from "../components/main/MainTestimonials";
import MainPricing from "../components/main/MainPricing";
import MainIntegrations from "../components/main/MainIntegrations";
import MainContact from "../components/main/MainContact";
import MainNewsletter from "../components/main/MainNewsletter";
import MainFooter from "../components/main/MainFooter";

const Main = () => {
  return (
    <div className="main-scope overflow-x-hidden">
      <MainNavBar />
      <main>
        <MainHero />
        <MainLogos />
        <MainFeature1 />
        <MainFeature2 />
        {/* <MainChatbots /> */}
        {/* <MainConversation /> */}
        {/* <MainTestimonials /> */}
        <MainPricing />
        {/* <MainIntegrations /> */}
        <MainContact />
        {/* <MainNewsletter /> */}
      </main>
      <MainFooter />
    </div>
  );
};

export default Main;
