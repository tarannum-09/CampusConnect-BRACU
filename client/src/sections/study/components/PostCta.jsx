// This component renders the right-rail card prompting users to post a new Study topic.
import { stBtnSun } from "../utils";

// Renders the "Post a topic" call-to-action card.
export default function PostCta({ className = "" }) {
  return (
    <div className={`rounded-2xl bg-kd-ink p-5 text-white ${className}`}>
      <h3 className="text-lg font-semibold">Stuck on something?</h3>
      <p className="mt-1.5 text-sm text-white/75">Post an unpaid topic for peers to claim, or set a budget for trusted help.</p>
      <a href="#/new" className={`${stBtnSun} mt-4 w-full`}>
        + Post a topic
      </a>
    </div>
  );
}
