import React, { useState } from "react";
import BusinessSection from "./businessSection.jsx";
import ModuleTwo from "./ModuleTwo.jsx";

export default function BusinessModule({
  auth,
  getAuth,
  isAdmin = false,
}) {
  const [activeModule, setActiveModule] = useState("business");

  return (
    <section className="campus-business-module">

      <style>{`
        .campus-business-module {
          width: 100%;
          min-height: 400px;
          color: #25263a;
        }

        .campus-module-nav {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          padding: 15px 22px;
          margin: 0 auto 15px;
          max-width: 1240px;
        }

        .campus-module-nav button {
          border: 1px solid #dedbea;
          background: #f2f0fa;
          color: #493b91;
          padding: 11px 19px;
          border-radius: 9px;
          font-weight: 650;
          cursor: pointer;
          transition: 0.2s;
        }

        .campus-module-nav button:hover {
          opacity: 0.85;
        }

        .campus-module-nav button.active {
          background: #5847bd;
          color: white;
          border-color: #5847bd;
        }

        .campus-module-content {
          width: 100%;
        }

        @media(max-width: 600px) {
          .campus-module-nav {
            padding: 10px;
          }

          .campus-module-nav button {
            flex: 1;
            min-width: 130px;
          }
        }
      `}</style>

      <nav className="campus-module-nav">

        <button
          type="button"
          className={
            activeModule === "business" ? "active" : ""
          }
          onClick={() => setActiveModule("business")}
        >
          Module 1 · Business Management
        </button>

        <button
          type="button"
          className={
            activeModule === "community" ? "active" : ""
          }
          onClick={() => setActiveModule("community")}
        >
          Module 2 · Community & Discovery
        </button>

      </nav>

      <div className="campus-module-content">

        {activeModule === "business" && (
          <BusinessSection
            auth={auth}
            getAuth={getAuth}
            isAdmin={isAdmin}
          />
        )}

        {activeModule === "community" && (
          <ModuleTwo
            auth={auth}
          />
        )}

      </div>

    </section>
  );
}