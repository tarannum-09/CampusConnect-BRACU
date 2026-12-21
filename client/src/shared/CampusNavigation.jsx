import { useEffect, useState } from "react";
import { clearAuth, getAuth } from "./authApi";

const sections = [
  {
    key: "khabar-dabar",
    title: "Khabar Dabar",
    home: "/khabar-dabar",
    studentFeatures: [
      { label: "KD Menu", href: "/khabar-dabar" },
      { label: "KD Orders", href: "/khabar-dabar#/orders" },
    ],
    adminFeatures: [
      { label: "KD Menu", href: "/khabar-dabar" },
      { label: "KD Orders", href: "/khabar-dabar#/orders" },
      { label: "Meal Hours", href: "/khabar-dabar#/meal-hours" },
      { label: "KD Sales", href: "/khabar-dabar#/sales" },
    ],
  },
  {
    key: "study",
    title: "Study",
    home: "/study",
    studentFeatures: [
      { label: "Study Browse", href: "/study#/" },
      { label: "Study Post", href: "/study#/new" },
    ],
    adminFeatures: [
      { label: "Study Browse", href: "/study#/" },
      { label: "Study Resources", href: "/study#/resources" },
      { label: "Study Sales", href: "/campus-admin?view=sales&section=study" },
    ],
  },
  {
    key: "mates-mobility",
    title: "Mates",
    home: "/mates-mobility?tab=admin",
    studentFeatures: [
      { label: "Mates Browse", href: "/mates-mobility?tab=browse" },
      { label: "Post Request", href: "/mates-mobility?tab=create" },
    ],
    adminFeatures: [
      { label: "Mates Browse", href: "/mates-mobility?tab=browse" },
      { label: "Moderation", href: "/mates-mobility?tab=admin" },
    ],
  },
  {
    key: "business",
    title: "Business",
    home: "/business?tab=admin",
    studentFeatures: [
      { label: "Business Explore", href: "/business?tab=explore" },
      { label: "Business Discover", href: "/business?module=community&tab=discover" },
    ],
    adminFeatures: [
      { label: "My Business", href: "/business?tab=mine" },
      { label: "Business Admin", href: "/business?tab=admin" },
    ],
  },
];

function currentFeatureMatches(href, path, currentHref) {
  const target = new URL(href, window.location.origin);
  const current = new URL(currentHref);
  if (target.pathname !== path) return false;

  const targetHash = target.hash.slice(1) || "/";
  const currentHash = current.hash.slice(1) || "/";
  const targetQuery = [...target.searchParams.entries()].sort();
  const currentQuery = [...current.searchParams.entries()].sort();

  if (
    target.pathname === "/khabar-dabar" &&
    targetHash === "/orders" &&
    (currentHash.startsWith("/order/") || currentHash.startsWith("/payment-result/"))
  ) {
    return true;
  }

  if (
    target.pathname === "/study" &&
    targetHash === "/" &&
    currentHash.startsWith("/topics/")
  ) {
    return true;
  }

  return targetHash === currentHash &&
    JSON.stringify(targetQuery) === JSON.stringify(currentQuery);
}

export default function CampusNavigation({ path }) {
  const [currentHref, setCurrentHref] = useState(() => window.location.href);
  const { user } = getAuth();
  const isCampusAdmin = user?.role === "campus_admin";
  const sectionAdmin = user?.role === "admin";
  const allowedSections = sectionAdmin
    ? sections.filter((section) => section.key === user.section)
    : sections;
  const activeSection = sections.find((section) => path.startsWith(`/${section.key}`));
  const sectionSalesLinks = [
    { key: "khabar-dabar", label: "KD Sales", href: "/khabar-dabar#/sales" },
    { key: "study", label: "Study Sales", href: "/campus-admin?view=sales&section=study" },
    { key: "mates-mobility", label: "Mates Records", href: "/campus-admin?view=sales&section=mates-mobility" },
    { key: "business", label: "Business Sales", href: "/campus-admin?view=sales&section=business" },
  ];
  const currentUrl = new URL(currentHref);
  const adminView = currentUrl.searchParams.get("view");
  const isStudyAdmin = sectionAdmin && user?.section === "study";
  const activeSalesKey = (isCampusAdmin || isStudyAdmin) && adminView === "sales"
    ? currentUrl.searchParams.get("section")
    : isCampusAdmin && path === "/khabar-dabar" && currentUrl.hash.startsWith("#/sales")
      ? "khabar-dabar"
      : "";
  const isModeration = isCampusAdmin && path === "/campus-admin" && adminView === "moderation";
  const isSectionSales = Boolean(activeSalesKey);
  const isDashboard =
    path === "/" ||
    path === "/dashboard" ||
    (isCampusAdmin && path === "/campus-admin" && !adminView);
  const dashboardHref = isCampusAdmin ? "/campus-admin" : "/dashboard";
  const sectionHome = activeSection
    ? sectionAdmin
      ? activeSection.home
      : (isCampusAdmin ? activeSection.adminFeatures : activeSection.studentFeatures)[0]?.href
    : dashboardHref;

  function goBack() {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const isPreviousAppPage =
      referrer?.origin === window.location.origin &&
      !["/login", "/register"].includes(referrer.pathname);

    if (window.history.length > 1 && isPreviousAppPage) {
      window.history.back();
      return;
    }

    const target = new URL(sectionHome, window.location.origin);
    const currentHash = window.location.hash.slice(1) || "/";
    const targetHash = target.hash.slice(1) || "/";
    const targetIsCurrent =
      target.pathname === path &&
      target.search === window.location.search &&
      targetHash === currentHash;
    window.location.assign(targetIsCurrent ? dashboardHref : sectionHome);
  }

  const brandHref = isCampusAdmin
    ? "/campus-admin"
    : sectionAdmin
      ? allowedSections[0]?.home || "/dashboard"
      : "/dashboard";
  const navClass = (active) =>
    `flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-[11px] font-medium sm:min-h-10 sm:px-2.5 sm:text-xs ${
      active
        ? "bg-kd-green-tint font-semibold text-kd-green-deep ring-1 ring-inset ring-kd-green-deep/20"
        : "text-kd-mute hover:bg-neutral-50 hover:text-kd-ink"
    }`;

  useEffect(() => {
    const updateLocation = () => setCurrentHref(window.location.href);
    window.addEventListener("hashchange", updateLocation);
    window.addEventListener("popstate", updateLocation);
    return () => {
      window.removeEventListener("hashchange", updateLocation);
      window.removeEventListener("popstate", updateLocation);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-kd-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-4 sm:px-6">
        <a
          href={brandHref}
          aria-label="CampusConnect home"
          className="flex shrink-0 items-center gap-2 rounded-lg text-black"
        >
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-black text-xs font-bold text-white sm:h-9 sm:w-9 sm:text-sm">CC</span>
          <span className="hidden whitespace-nowrap text-base font-bold tracking-tight lg:inline">CampusConnect</span>
        </a>

        <nav aria-label="CampusConnect features" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto sm:gap-1">
          <a
            href={dashboardHref}
            className={navClass(isDashboard)}
            aria-current={isDashboard ? "page" : undefined}
          >
            Dashboard
          </a>
          {isCampusAdmin ? (
            sectionSalesLinks.map((section) => (
              <a
                key={section.key}
                href={section.href}
                className={navClass(activeSalesKey === section.key)}
                aria-current={activeSalesKey === section.key ? "page" : undefined}
              >
                {section.label}
              </a>
            ))
          ) : allowedSections.flatMap((section) => {
            const features = sectionAdmin ? section.adminFeatures : section.studentFeatures;
            return features.map((feature) => (
              <a
                key={`${section.key}-${feature.label}`}
                href={feature.href}
                className={navClass(currentFeatureMatches(feature.href, path, currentHref))}
                aria-current={currentFeatureMatches(feature.href, path, currentHref) ? "page" : undefined}
                title={section.title}
              >
                {feature.label}
              </a>
            ));
          })}
          {isCampusAdmin && (
            <a
              href="/campus-admin?view=moderation"
              className={navClass(isModeration)}
              aria-current={isModeration ? "page" : undefined}
            >
              Moderation
            </a>
          )}
        </nav>

        <button
          type="button"
          onClick={() => {
            clearAuth();
            window.location.assign("/login");
          }}
          className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-kd-line bg-neutral-50 px-2 text-[11px] font-semibold text-kd-ink hover:bg-neutral-100 sm:min-h-10 sm:px-2.5 sm:text-xs"
        >
          Logout
        </button>
      </div>
      <div className="border-t border-kd-line bg-neutral-50">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 text-xs sm:px-6 sm:text-sm">
          {!isDashboard && (
            <button
              type="button"
              onClick={goBack}
              className="flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-2 font-medium text-kd-green-deep hover:bg-white"
            >
              <span aria-hidden="true">&larr;</span> Back
            </button>
          )}
          <ol className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <li>
              <a href={dashboardHref} className={isDashboard ? "font-medium text-kd-ink" : "font-medium text-kd-green-deep hover:underline"}>
                Dashboard
              </a>
            </li>
            {activeSection && (
              <>
                <li aria-hidden="true" className="text-kd-mute">/</li>
                <li className="text-kd-mute">{activeSection.title}</li>
              </>
            )}
            {path === "/campus-admin" && (
              <>
                <li aria-hidden="true" className="text-kd-mute">/</li>
                <li aria-current="page" className="text-kd-mute">
                  {isSectionSales
                    ? `${sectionSalesLinks.find((section) => section.key === activeSalesKey)?.label || "Section"}`
                    : isModeration
                      ? "Moderation"
                      : "Campus admin"}
                </li>
              </>
            )}
            {!isDashboard && activeSection && (
              <>
                <li aria-hidden="true" className="text-kd-mute">/</li>
                <li aria-current="page" className="text-kd-mute">
                  {sections
                    .flatMap((section) => [...section.studentFeatures, ...section.adminFeatures])
                    .find((feature) => currentFeatureMatches(feature.href, path, currentHref))?.label || "Section"}
                </li>
              </>
            )}
          </ol>
        </nav>
      </div>
    </header>
  );
}
