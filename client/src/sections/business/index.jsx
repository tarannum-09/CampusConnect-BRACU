import React, { useState } from "react";
import BusinessSection from "./businessSection.jsx";
import ModuleTwo from "./ModuleTwo.jsx";
import { getAuth } from "../../shared/authApi";

export default function BusinessModule({
  auth,
  isAdmin = false,
}) {
  const [activeModule] = useState(() =>
    new URLSearchParams(window.location.search).get("module") === "community"
      ? "community"
      : "business"
  );

  return (
    <section className="campus-business-module">
      <div className="w-full">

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