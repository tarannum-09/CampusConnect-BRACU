// This modal shows any Study user's profile, trust rating breakdown, recent ratings, and consultation actions.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stCard, stChip, userIdOf } from "../utils";
import ConsultationModal from "./ConsultationModal";
import SlotBookingModal from "./SlotBookingModal";
import { Avatar, ErrorBox, Notice, Spinner, TrustBar, TrustPill } from "./shared";

// Displays a user's Study profile with trust breakdown, ratings summary, and consultation options.
export default function UserProfileModal({ userId, initialUser, topicId, onClose }) {
  const { user: me } = getStudyAuth();
  const isMe = Boolean(me && String(userId) === userIdOf(me));
  const [trust, setTrust] = useState(null);
  const [ratings, setRatings] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [subModal, setSubModal] = useState("");

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      studyApi.trust(userId),
      studyApi.userRatings(userId).catch(() => null),
      studyApi.availability({ helperId: userId }).catch(() => ({ slots: [] })),
    ])
      .then(([t, r, a]) => {
        if (!live) return;
        setTrust(t);
        setRatings(r);
        setSlots(a?.slots || []);
        setError(null);
      })
      .catch((err) => { if (live) setError(err); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [userId]);

  const profileUser = trust?.user || { _id: userId, name: initialUser?.name || "User", department: initialUser?.department || "CSE" };

  if (subModal === "consult") {
    return (
      <ConsultationModal
        helper={profileUser}
        topicId={topicId}
        onClose={() => setSubModal("")}
        onRequested={(msg) => { setSubModal(""); setNotice(`${msg}. Track it under Consultations.`); }}
      />
    );
  }
  if (subModal === "book") {
    return (
      <SlotBookingModal
        helper={profileUser}
        onClose={() => setSubModal("")}
        onBooked={(msg) => { setSubModal(""); setNotice(`${msg}. View it under Sessions.`); }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className={`${stCard} max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto p-5`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={profileUser.name} size="lg" />
            <div>
              <h2 className="text-lg font-semibold leading-tight">{profileUser.name}</h2>
              <p className="text-xs text-kd-mute">{profileUser.department || "CSE"} · {profileUser.tag || "student"}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close profile" className="text-sm text-kd-mute hover:text-kd-ink">✕</button>
        </div>

        {notice && <Notice>{notice}</Notice>}
        <ErrorBox error={error} />
        {loading && <Spinner label="Loading profile…" />}

        {!loading && trust && (
          <>
            <div className="rounded-xl bg-neutral-50 p-4">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-emerald-600 tabular-nums">{trust.trustScore}</span>
                <span className="text-sm text-kd-mute">/ 100</span>
                <span className="ml-auto"><TrustPill score={trust.trustScore} label={trust.trustLabel} /></span>
              </div>
              <TrustBar score={trust.trustScore} color="bg-emerald-500" className="mt-2.5" />
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-kd-mute">
                <span>Avg rating <b className="text-kd-ink">{trust.avgRating || 0} ★</b> ({ratings?.totalRatings || 0})</span>
                <span>Best answers <b className="text-kd-ink">{trust.acceptedAnswers || 0}</b></span>
                <span>Reputation <b className="text-kd-ink">{trust.reputation || 0}</b></span>
              </div>
            </div>

            {trust.badges?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {trust.badges.map((badge) => <span key={badge} className={`${stChip} bg-amber-50 text-amber-800`}>{badge}</span>)}
              </div>
            )}

            <dl className="divide-y divide-kd-line text-sm">
              {trust.breakdown.map((row) => (
                <div key={row.item} className="flex items-center justify-between gap-3 py-2">
                  <dt><span className="block font-medium">{row.item}</span><span className="block text-xs text-kd-mute">{row.detail}</span></dt>
                  <dd className={`font-semibold tabular-nums ${row.points < 0 ? "text-red-600" : ""}`}>{row.points > 0 ? "+" : ""}{row.points}</dd>
                </div>
              ))}
            </dl>

            {ratings?.ratings?.length > 0 && (
              <div className="border-t border-kd-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Recent reviews</p>
                <ul className="mt-2 space-y-2">
                  {ratings.ratings.slice(0, 2).map((rev) => (
                    <li key={rev._id} className="rounded-xl bg-neutral-50 p-2.5 text-xs">
                      <p className="font-semibold">{rev.rating} ★ <span className="font-normal text-kd-mute">from {rev.from || "User"}</span></p>
                      {rev.comment && <p className="mt-0.5 text-gray-700">{rev.comment}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!isMe && (
              <div className="flex flex-wrap gap-2 border-t border-kd-line pt-3">
                <button type="button" onClick={() => setSubModal("consult")} className={`${stBtnPrimary} flex-1`}>Request Consultation</button>
                <button type="button" onClick={() => setSubModal("book")} className={`${stBtnGhost} flex-1`}>
                  {slots.length > 0 ? "Book Meeting Slot" : "Check Meeting Slots"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
