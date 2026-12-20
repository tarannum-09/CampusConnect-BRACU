// Module 3: shows an order's progress Pending → Accepted → Ready → Completed (or Cancelled).
import { ORDER_STEPS } from "../constants";

export default function StatusSteps({ status }) {
  if (status === "cancelled") {
    return <p className="mt-2 rounded-lg bg-stone-100 p-2 text-sm font-semibold text-stone-700">Order cancelled</p>;
  }
  const current = ORDER_STEPS.indexOf(status);
  return (
    <ol className="mt-2 grid grid-cols-4 gap-1 text-center text-xs" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((step, index) => (
        <li key={step} className={`rounded-full px-1 py-1 capitalize ${index <= current ? "bg-purple-700 text-white" : "bg-stone-100 text-stone-500"}`}>
          {step}
        </li>
      ))}
    </ol>
  );
}
