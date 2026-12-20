// Module 3: shows an order's progress Pending → Accepted → Ready → Completed (or Cancelled).
import { ORDER_STEPS } from "../constants";

export default function StatusSteps({ status }) {
  if (status === "cancelled") {
    return <p className="mt-3 rounded-xl bg-stone-100 p-2 text-center text-sm text-stone-600">Order cancelled</p>;
  }
  const current = ORDER_STEPS.indexOf(status);
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1 text-center text-xs" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((step, index) => (
        <li key={step} className="capitalize">
          <div className={`mb-1 h-1.5 rounded-full ${index <= current ? "bg-[#b5482f]" : "bg-stone-200"}`} />
          <span className={index <= current ? "text-stone-800" : "text-stone-400"}>{step}</span>
        </li>
      ))}
    </ol>
  );
}
