// This modal displays a Mates & Mobility participant's public profile, average rating, and reviews.
import { useEffect, useState } from "react";
import { mmApi } from "../api";

export default function PublicProfileModal({ userId, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    setError("");
    mmApi
      .getPublicProfile(userId)
      .then(setProfile)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [userId]);

  if (!userId) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-kd-line pb-3">
          <h3 className="text-lg font-bold">Mate Profile & Ratings</h3>
          <button type="button" onClick={onClose} className="rounded-full border border-kd-line px-3 py-1 text-xs font-semibold">
            Close
          </button>
        </div>

        {loading && <p className="text-sm text-kd-mute">Loading profile...</p>}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-kd-red-deep">{error}</p>}

        {profile && !loading && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xl font-bold">{profile.name}</h4>
              <p className="text-xs text-kd-mute">
                {profile.department ? `${profile.department} · ` : ""}
                {profile.preferredArea || "Campus area not set"}
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/60 p-4">
              <p className="text-xs text-kd-mute">Average Mate Rating</p>
              <p className="mt-1 text-2xl font-bold text-kd-green-deep">
                {profile.ratingCount > 0 ? `★ ${profile.avgRating} / 5` : "No ratings yet"}
              </p>
              <p className="text-xs text-kd-mute">{profile.ratingCount} review(s)</p>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wide text-kd-mute">Recent Reviews</h5>
              {(profile.recentRatings || []).length === 0 && (
                <p className="text-xs text-kd-mute">No participant reviews yet.</p>
              )}
              {(profile.recentRatings || []).map((r) => (
                <div key={r._id} className="rounded-xl border border-kd-line p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{r.raterName}</span>
                    <span>★ {r.stars}</span>
                  </div>
                  {r.comment && <p className="mt-1 text-kd-mute">{r.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
