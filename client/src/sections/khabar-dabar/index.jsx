// This component mounts the complete Khabar Dabar student and admin screens.
import { useEffect, useState } from "react";
import { ROLE } from "./role";
import { useCart } from "./cart";
import StudentMenu from "./components/StudentMenu";
import { Cart, Checkout, Payment, PaymentResult, OrderDetails, MyOrders } from "./components/StudentFlow";
import AdminMenu from "./components/AdminMenu";
import AdminOrders from "./components/AdminOrders";
import AdminMealHours from "./components/AdminMealHours";
import AdminSales from "./components/AdminSales";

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

function Shell({ children }) {
  return <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">{children}</main>;
}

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
  else if (route === "/orders") page = <MyOrders cart={cart} />;
  else if (route.startsWith("/order/")) page = <OrderDetails id={route.split("/")[2]} />;

  return (
    <Shell>{page}</Shell>
  );
}

function AdminApp() {
  const route = useRoute();
  return (
    <Shell>
      {route === "/orders"
        ? <AdminOrders />
        : route === "/meal-hours"
          ? <AdminMealHours />
          : route === "/sales"
            ? <AdminSales />
            : <AdminMenu />}
    </Shell>
  );
}

// ROLE decides the whole interface; there is no link between the two.
export default function App() {
  return ROLE === "admin" ? <AdminApp /> : <StudentApp />;
}
