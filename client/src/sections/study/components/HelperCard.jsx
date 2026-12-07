// This component displays a selected helper's Study Section trust score and breakdown.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stCard, stChip } from "../utils";
import { Avatar, TrustBar, TrustPill } from "./shared";

// Renders a sidebar card with a selected helper's trust score breakdown.
export default function HelperCard({ helper, claimed }) {
  const [trust, setTrust] = useState(null);

  useEffect(() => {
    studyApi.trust(helper._id).then(setTrust).catch(() => {});
  }, [helper._id]);

  return (
    <div className={`${stCard} p-5`}>
      <span className={`${stChip} bg-emerald-50 text-emerald-700`}>{claimed ? "Helper · helping now" : "Helper"}</span>
      <div className="mt-3 flex items-center gap-3">
        <Avatar name={helper.name} size="lg" />
        <div>
          <p className="font-semibold">{helper.name}</p>
          <p className="text-xs text-kd-mute">{helper.department || "CSE"} · BRAC University</p>
        </div>
      </div>
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="text-4xl font-bold text-emerald-600 tabular-nums">{helper.trustScore}</span>
        <span className="text-kd-mute">/ 100</span>
        <span className="ml-auto"><TrustPill score={helper.trustScore} label={helper.trustLabel} /></span>
      </div>
      <TrustBar score={helper.trustScore} color="bg-emerald-500" className="mt-3" />
      {trust && (
        <dl className="mt-4 divide-y divide-kd-line text-sm">
          {trust.breakdown.map((row) => (
            <div key={row.item} className="flex items-center justify-between gap-3 py-2">
              <dt>
                <span className="block">{row.item}</span>
                <span className="block text-xs text-kd-mute">{row.detail}</span>
              </dt>
              <dd className={`font-semibold tabular-nums ${row.points < 0 ? "text-red-600" : ""}`}>{row.points > 0 ? "+" : ""}{row.points}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
