// This component mounts the complete Khabar Dabar student and admin screens.
import { useEffect, useState } from "react";
import { ROLE } from "./role";
import { useCart } from "./cart";
import { Logo } from "./components/shared";
import StudentMenu from "./components/StudentMenu";
import { Cart, Checkout, Payment, PaymentResult, OrderDetails, MyOrders } from "./components/StudentFlow";
import AdminMenu from "./components/AdminMenu";
import AdminOrders from "./components/AdminOrders";
import AdminMealHours from "./components/AdminMealHours";

const useRoute = () => {
  const read = () => location.hash.replace(/^#/, "") || "/";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => { setRoute(read()); scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
};

function Shell({ badge, nav, children }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-kd-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <a href="#/" className="flex items-center gap-2 text-xl font-bold">
            <Logo className="h-12 w-12" />
            <span>Khabar <span className="text-kd-red-deep">Dabar</span></span>
            {badge && <span className="ml-1 rounded-full bg-kd-green-tint px-3 py-0.5 text-xs font-semibold text-kd-green-deep">{badge}</span>}
          </a>
          <nav className="flex items-center gap-1 text-sm font-medium sm:gap-3">{nav}</nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">{children}</main>
    </>
  );
}

const tab = (active) => `flex min-h-10 items-center rounded-full px-4 ${active ? "bg-kd-green-tint font-semibold text-kd-green-deep" : "text-kd-mute"}`;

function StudentApp() {
  const route = useRoute();
  const cart = useCart();
  const [draft, setDraft] = useState(() => {
    const d = new Date(Date.now() + 30 * 60000); // default pickup: 30 minutes from now
    let name = ""; try { name = localStorage.getItem("kd-name") || ""; } catch { /* ignore */ }
    return { name, phone: "", date: d.toLocaleDateString("en-CA"), time: d.toTimeString().slice(0, 5) };
  });
  const updateDraft = (d) => { setDraft(d); try { localStorage.setItem("kd-name", d.name); } catch { /* ignore */ } };

  let page = <StudentMenu cart={cart} />;
  if (route === "/cart") page = <Cart cart={cart} />;
  else if (route === "/checkout") page = <Checkout cart={cart} draft={draft} setDraft={updateDraft} />;
  else if (route === "/payment") page = <Payment cart={cart} draft={draft} />;
  else if (route.startsWith("/payment-result/")) {
    const [, , id, result] = route.split("/");
    page = <PaymentResult id={id} result={result} cart={cart} />;
  }
  else if (route === "/orders") page = <MyOrders />;
  else if (route.startsWith("/order/")) page = <OrderDetails id={route.split("/")[2]} />;

  return (
    <Shell nav={<>
      <a href="#/orders" className={tab(route === "/orders")}>Your orders</a>
      <a href="#/cart" className="flex min-h-10 items-center rounded-full bg-kd-green-deep px-4 font-semibold text-white" aria-label={`Your order, ${cart.count} items`}>
        Order · {cart.count}
      </a>
    </>}>{page}</Shell>
  );
}

function AdminApp() {
  const route = useRoute();
  return (
    <Shell badge="Staff" nav={<>
      <a href="#/" className={tab(route === "/")}>Menu</a>
      <a href="#/orders" className={tab(route === "/orders")}>Orders</a>
      <a href="#/meal-hours" className={tab(route === "/meal-hours")}>Meal hours</a>
    </>}>
      {route === "/orders" ? <AdminOrders /> : route === "/meal-hours" ? <AdminMealHours /> : <AdminMenu />}
    </Shell>
  );
}

// ROLE decides the whole interface; there is no link between the two.
export default function App() {
  return ROLE === "admin" ? <AdminApp /> : <StudentApp />;
}
