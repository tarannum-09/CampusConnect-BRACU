// This component lets completed meetup participants rate each other and lets users report posts or users.
import { useState } from "react";
import { REPORT_REASONS } from "../constants";

export default function RatingAndReportBox({ post, currentUserId, ratings, onRate, onReport }) {
  const [rateeId, setRateeId] = useState("");
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [targetType, setTargetType] = useState("post");

  const participants = [
    { userId: post.posterId, name: post.posterName },
    ...(post.acceptedUsers || []).map((m) => ({ userId: m.userId, name: m.name })),
  ].filter((p) => p.userId !== currentUserId);

  const canRate = post.status === "Completed" && (post.isPoster || post.isAccepted) && participants.length > 0;

  // This function submits a 1-5 star rating for a co-participant.
  async function submitRating(event) {
    event.preventDefault();
    const chosen = rateeId || participants[0]?.userId;
    if (!chosen) return;
    await onRate({ rateeId: chosen, stars: Number(stars), comment });
    setComment("");
  }

  // This function submits a safety report against the post or poster.
  async function submitReport(event) {
    event.preventDefault();
    await onReport({
      targetType,
      targetPostId: targetType === "post" ? post._id : "",
      targetUserId: post.posterId,
      targetLabel: targetType === "post" ? post.title : post.posterName,
      reason,
      details,
    });
    setDetails("");
  }

  if (!canRate && post.isPoster) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {canRate && (
        <form onSubmit={submitRating} className="space-y-3 rounded-2xl border border-kd-line bg-white p-4">
          <h4 className="text-sm font-bold">Rate a Meetup Participant</h4>
          <select value={rateeId || participants[0]?.userId || ""} onChange={(e) => setRateeId(e.target.value)} className="min-h-9 w-full rounded-xl border border-kd-line px-3 text-xs">
            {participants.map((p) => <option key={p.userId} value={p.userId}>{p.name}</option>)}
          </select>
          <select value={stars} onChange={(e) => setStars(e.target.value)} className="min-h-9 w-full rounded-xl border border-kd-line px-3 text-xs">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? "s" : ""}</option>)}
          </select>
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Short review comment" className="min-h-9 w-full rounded-xl border border-kd-line px-3 text-xs" />
          <button className="rounded-full bg-kd-green-deep px-4 py-1.5 text-xs font-semibold text-white">Submit Rating</button>
          {ratings.length > 0 && (
            <div className="space-y-1 border-t border-kd-line pt-2 text-xs text-kd-mute">
              {ratings.map((r) => <p key={r._id}>{r.raterName} rated {r.rateeName}: ★ {r.stars} {r.comment ? `— ${r.comment}` : ""}</p>)}
            </div>
          )}
        </form>
      )}

      {!post.isPoster && (
        <form onSubmit={submitReport} className="space-y-3 rounded-2xl border border-red-200 bg-red-50/40 p-4">
          <h4 className="text-sm font-bold text-kd-red-deep">Report Post or User</h4>
          <select value={targetType} onChange={(e) => setTargetType(e.target.value)} className="min-h-9 w-full rounded-xl border border-kd-line bg-white px-3 text-xs">
            <option value="post">Report this post</option>
            <option value="user">Report poster ({post.posterName})</option>
          </select>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-9 w-full rounded-xl border border-kd-line bg-white px-3 text-xs">
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional details for moderators" className="min-h-9 w-full rounded-xl border border-kd-line bg-white px-3 text-xs" />
          <button className="rounded-full bg-kd-red-deep px-4 py-1.5 text-xs font-semibold text-white">Send Safety Report</button>
        </form>
      )}
    </div>
  );
}
