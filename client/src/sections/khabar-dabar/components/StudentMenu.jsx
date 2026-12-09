// This screen shows the Khabar Dabar menu and lets users add foods to the KD cart.
import { useMemo, useState } from "react";
import { FoodImage, Message, tk, useMenu } from "./shared";

function Stepper({ food, cart }) {
  const btn = "grid h-10 w-10 place-items-center rounded-full bg-neutral-100 text-xl font-semibold hover:bg-neutral-200";
  return (
    <div className="flex items-center gap-3" role="group" aria-label={`${food.name} quantity`}>
      <button className={btn} onClick={() => cart.dec(food.id)} aria-label={`Remove one ${food.name}`}>−</button>
      <span className="min-w-5 text-center font-semibold" aria-live="polite">{cart.qtyOf(food.id)}</span>
      <button className={btn} onClick={() => cart.inc(food.id)} aria-label={`Add one more ${food.name}`}>+</button>
    </div>
  );
}

function FoodCard({ food, cart }) {
  const out = !food.available;
  const inCart = cart.qtyOf(food.id) > 0;
  return (
    <li className={`flex gap-4 border-b border-kd-line py-4 sm:flex-col sm:gap-3 sm:rounded-2xl sm:border sm:p-3 ${out ? "bg-neutral-50" : ""}`}>
      <FoodImage food={food} className={`h-24 w-24 shrink-0 rounded-xl sm:h-40 sm:w-full ${out ? "opacity-50 grayscale" : ""}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className={`text-base font-medium ${out ? "text-kd-mute" : ""}`}>{food.name}</h3>
        {food.description && <p className="line-clamp-2 text-sm text-kd-mute">{food.description}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <span className={`text-lg font-semibold ${out ? "text-kd-mute line-through" : "text-kd-green-deep"}`}>{tk(food.price)}</span>
          {out ? (
            <span className="rounded-full border border-kd-red-deep px-3 py-1 text-xs font-semibold text-kd-red-deep">Out of stock</span>
          ) : inCart ? <Stepper food={food} cart={cart} /> : (
            <button onClick={() => cart.add(food)} aria-label={`Add ${food.name} to order`}
              className="min-h-10 rounded-full bg-kd-green-deep px-5 text-sm font-semibold text-white hover:bg-[#066a35]">
              Add to order
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function StudentShortcuts({ cartCount, vertical = false }) {
  const layout = vertical ? "flex flex-col gap-1" : "flex gap-2";
  const linkStyle = "flex min-h-10 items-center justify-between rounded-xl border border-kd-line px-3 text-sm font-medium text-kd-ink hover:bg-neutral-50";

  return (
    <nav aria-label="Order shortcuts" className={layout}>
      <a href="#/cart" className={linkStyle}>
        Cart <span className="ml-3 rounded-full bg-kd-green-tint px-2 py-0.5 text-xs font-semibold text-kd-green-deep">{cartCount}</span>
      </a>
      <a href="#/orders" className={linkStyle}>Your orders</a>
    </nav>
  );
}

export default function StudentMenu({ cart }) {
  const { foods, categories, mealHours, loading, error, reload } = useMenu(15000);
  const [category, setCategory] = useState(null);
  const [query, setQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const openCategories = categories.filter((name) => mealHours.some((meal) => meal.category === name && meal.isOpen));
  const closedMeals = mealHours.filter((meal) => !meal.isOpen);
  const active = openCategories.includes(category) ? category : openCategories[0];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods
      .filter((f) => mealHours.some((meal) => meal.category === f.category && meal.isOpen))
      .filter((f) => f.category === active)
      .filter((f) => !onlyAvailable || f.available)
      .filter((f) => !q || `${f.name} ${f.description}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.available) - Number(a.available)); // available items first
  }, [foods, mealHours, active, query, onlyAvailable]);

  const mealIsOpen = (name) => mealHours.some((meal) => meal.category === name && meal.isOpen);
  const mealTime = (name) => mealHours.find((meal) => meal.category === name);

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-8">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <nav aria-label="Categories" className="space-y-1">
            {categories.map((c) => (
              <button key={c} disabled={!mealIsOpen(c)} onClick={() => setCategory(c)} aria-current={c === active}
                className={`block w-full rounded-xl px-4 py-3 text-left text-lg ${c === active ? "bg-kd-green-tint font-semibold text-kd-green-deep" : "text-kd-mute hover:bg-neutral-50"} disabled:cursor-not-allowed disabled:opacity-40`}>
                {c}
              </button>
            ))}
          </nav>
          <div className="mt-4 border-t border-kd-line pt-4">
            <StudentShortcuts cartCount={cart.count} vertical />
          </div>
        </div>
      </aside>

      <section>
        <nav aria-label="Categories" className="mb-4 flex gap-6 overflow-x-auto border-b border-kd-line lg:hidden">
          {categories.map((c) => (
            <button key={c} disabled={!mealIsOpen(c)} onClick={() => setCategory(c)} aria-current={c === active}
              className={`shrink-0 border-b-4 py-3 text-lg ${c === active ? "border-kd-green-deep font-semibold" : "border-transparent text-kd-mute"} disabled:cursor-not-allowed disabled:opacity-40`}>
              {c}
            </button>
          ))}
        </nav>
        <div className="mb-4 lg:hidden">
          <StudentShortcuts cartCount={cart.count} />
        </div>

        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex-1">
            <span className="sr-only">Search food</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search food"
              className="min-h-11 w-full rounded-full border border-kd-line px-5 text-sm" />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} className="h-5 w-5 accent-kd-green-deep" />
            Show available only
          </label>
        </div>

        {error && <Message onRetry={reload}>{error}</Message>}
        {loading && <p className="py-10 text-center text-kd-mute">Loading menu…</p>}
        {!loading && !error && closedMeals.map((meal) => (
          <p key={meal.category} className="mb-2 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-kd-mute" role="status">
            {meal.category} hours are closed ({meal.startTime}-{meal.endTime} Bangladesh time).
          </p>
        ))}
        {!loading && !error && !active && (
          <p className="py-10 text-center text-kd-mute">All meal categories are currently closed.</p>
        )}
        {!loading && !error && active && visible.length === 0 && (
          <p className="py-10 text-center text-kd-mute">
            No {active} items match. Try another search.
          </p>
        )}

        <ul className="sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {visible.map((f) => <FoodCard key={f.id} food={f} cart={cart} />)}
        </ul>
      </section>
    </div>
  );
}
