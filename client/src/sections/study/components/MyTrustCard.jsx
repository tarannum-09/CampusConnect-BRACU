// This component displays the logged-in user's Study Section trust score and breakdown.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { stCard, userIdOf } from "../utils";
import { TrustBar, TrustPill } from "./shared";

// Loads and displays the current user's 0-100 trust score card.
export default function MyTrustCard() {
  const { user } = getStudyAuth();
  const [trust, setTrust] = useState(null);
  const myId = userIdOf(user);

  useEffect(() => {
    if (!myId) return;
    studyApi.trust(myId).then(setTrust).catch(() => {});
  }, [myId]);

  if (!trust) return null;
  return (
    <div className={`${stCard} p-5`}>
      <h3 className="font-semibold">Your trust score</h3>
      <div className="mt-3 flex items-center gap-2.5">
        <span className="text-4xl font-bold tabular-nums">{trust.trustScore}</span>
        <TrustPill score={trust.trustScore} label={trust.trustLabel} />
      </div>
      <TrustBar score={trust.trustScore} className="mt-4" />
      <div className="mt-1.5 flex justify-between text-xs text-kd-mute">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>80</span>
        <span>100</span>
      </div>
    </div>
  );
}
