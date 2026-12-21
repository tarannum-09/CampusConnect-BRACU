// This modal shows full post details, map, join requests, contact reveal, chat, completion, and ratings.
import { useEffect, useState } from "react";
import { mmApi } from "../api";
import { CATEGORY_STYLE, STATUS_STYLE, googleDirectionsLink, googleMapsLink } from "../constants";
import MatchChatBox from "./MatchChatBox";
import RatingAndReportBox from "./RatingAndReportBox";

export default function PostDetailModal({ postId, currentUserId, onClose, onOpenProfile, onRefresh, onNotice, onError }) {
  const [post, setPost] = useState(null);
  const [joinRequests, setJoinRequests] = useState([]);
  const [messages, setMessages] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [joinMessage, setJoinMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // This function loads the full post plus any matched chat, join requests, and ratings.
  async function loadDetails() {
    setLoading(true);
    try {
      const detail = await mmApi.post(postId);
      setPost(detail);
      const list = [mmApi.ratings(postId).then(setRatings)];
      if (detail.isPoster) list.push(mmApi.postJoinRequests(postId).then(setJoinRequests));
      if (detail.isPoster || detail.isAccepted) list.push(mmApi.messages(postId).then(setMessages));
      await Promise.all(list);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (postId) loadDetails();
  }, [postId]);

  useEffect(() => {
    if (!postId || !post || (!post.isPoster && !post.isAccepted)) return undefined;
    const timer = window.setInterval(() => {
      mmApi.messages(postId).then(setMessages).catch(() => {});
    }, 10000);
    return () => window.clearInterval(timer);
  }, [postId, post?.isPoster, post?.isAccepted]);

  // This function wraps modal actions, reloads details, and notifies the parent list.
  async function runAction(task, successMessage) {
    try {
      await task();
      if (successMessage) onNotice(successMessage);
      await loadDetails();
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  if (!postId) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/45 p-4 sm:p-6">
      <div className="my-4 w-full max-w-4xl space-y-5 rounded-3xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-kd-line pb-3">
          <div>
            {post && (
              <div className="mb-2 flex flex-wrap gap-2">
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${CATEGORY_STYLE[post.category]}`}>{post.category}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[post.status]}`}>{post.status}</span>
                {post.isPoster ? (
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-kd-ink">Your post</span>
                ) : (
                  <span className="rounded-full bg-kd-green-tint px-3 py-1 text-xs font-semibold text-kd-green-deep">{post.matchScore}% match</span>
                )}
              </div>
            )}
            <h2 className="text-xl font-bold">{post ? post.title : "Loading post..."}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-kd-line px-4 py-1.5 text-sm font-semibold">Close</button>
        </div>

        {loading && <p className="text-sm text-kd-mute">Loading mate request details...</p>}

        {post && (
          <>
            <p className="text-sm">{post.purpose}</p>
            <div className="grid gap-3 rounded-2xl bg-neutral-50 p-4 text-xs sm:grid-cols-3">
              <div><span className="text-kd-mute">Area:</span> <strong>{post.area}</strong></div>
              <div><span className="text-kd-mute">When:</span> <strong>{post.eventDate} · {post.eventTime}</strong></div>
              <div><span className="text-kd-mute">Seats left:</span> <strong>{post.seatsLeft} / {post.seatsNeeded}</strong></div>
              <div><span className="text-kd-mute">{post.category === "Roommate" ? "Campus / Block:" : "Pickup:"}</span> <strong>{post.pickupPlace || "—"}</strong></div>
              <div><span className="text-kd-mute">{post.category === "Roommate" ? "Room:" : "Destination:"}</span> <strong>{post.destinationPlace || "—"}</strong></div>
              <div><span className="text-kd-mute">{post.category === "Roommate" ? "Room Type:" : "Budget:"}</span> <strong>{post.category === "Roommate" ? "TARC / 4-member" : `${post.budget} Tk`}</strong></div>
              <div><span className="text-kd-mute">Gender Pref:</span> <strong>{post.genderPreference}</strong></div>
              <div><span className="text-kd-mute">Department:</span> <strong>{post.department || "Any"}</strong></div>
              <div><span className="text-kd-mute">Companions:</span> <strong>{post.companionsNote || "Solo"}</strong></div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onOpenProfile && onOpenProfile(post.posterId)}
                className="rounded-full bg-neutral-100 px-3 py-1 font-semibold hover:bg-neutral-200"
              >
                Poster: {post.posterName} {post.posterRating?.ratingCount > 0 ? `(★ ${post.posterRating.avgRating})` : ""}
              </button>
              {!post.isPoster && (post.matchReasons || []).map((r) => (
                <span key={r} className="rounded-full bg-kd-green-tint px-3 py-1 font-medium text-kd-green-deep">{r}</span>
              ))}
              <a href={googleMapsLink(post)} target="_blank" rel="noreferrer" className="rounded-full border border-kd-line px-3 py-1 font-semibold">Google Maps</a>
              <a href={googleDirectionsLink(post)} target="_blank" rel="noreferrer" className="rounded-full border border-kd-line px-3 py-1 font-semibold">Directions</a>
            </div>

            {post.contactUnlocked ? (
              <div className="rounded-2xl border border-emerald-200 bg-kd-green-tint/40 p-4 text-xs">
                <h4 className="font-bold text-kd-green-deep">
                  {post.isPoster ? "Your Contact Details (hidden until you accept a mate)" : "Unlocked Contact Details (Matched Group Only)"}
                </h4>
                <p className="mt-1">Poster: {post.posterName} ({post.posterEmail || "—"}) · Phone: {post.contactPhone || "Not provided"}</p>
                {post.contactNote && <p className="mt-1">Note: {post.contactNote}</p>}
              </div>
            ) : (
              <p className="rounded-2xl border border-kd-line bg-neutral-50 p-3 text-xs text-kd-mute">
                Contact details and private group chat unlock automatically once the poster accepts your join request.
              </p>
            )}

            {!post.isPoster && !post.isAccepted && post.status === "Open" && post.seatsLeft > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => mmApi.sendJoinRequest(post._id, joinMessage), "Join request sent!");
                }}
                className="flex flex-wrap gap-2 rounded-2xl border border-kd-line p-4"
              >
                <input
                  value={joinMessage}
                  onChange={(e) => setJoinMessage(e.target.value)}
                  placeholder="Write a short message (e.g. I'm also going from Sector 7)"
                  className="min-h-10 flex-1 rounded-xl border border-kd-line px-3 text-sm"
                  required
                />
                <button className="rounded-full bg-kd-green-deep px-5 py-2 text-sm font-semibold text-white">Request to Join</button>
              </form>
            )}

            {post.myJoinRequest && !post.isPoster && (
              <p className="text-xs font-semibold text-kd-mute">Your join request status: {post.myJoinRequest.status}</p>
            )}

            {post.isPoster && (
              <div className="space-y-3 rounded-2xl border border-kd-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold">Incoming Join Requests ({joinRequests.length})</h4>
                  {post.status !== "Completed" && post.status !== "Closed" && (
                    <button
                      type="button"
                      onClick={() => runAction(() => mmApi.completePost(post._id), "Meetup marked Completed!")}
                      className="rounded-full bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Mark Meetup Completed
                    </button>
                  )}
                </div>
                {joinRequests.length === 0 && <p className="text-xs text-kd-mute">No join requests yet.</p>}
                {joinRequests.map((jr) => (
                  <div key={jr._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 p-3 text-xs">
                    <div>
                      <p className="font-bold">{jr.requesterName} ({jr.status})</p>
                      <p className="text-kd-mute">{jr.message}</p>
                    </div>
                    {jr.status === "Pending" && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => runAction(() => mmApi.respondJoinRequest(jr._id, "accept"), "Mate accepted!")} className="rounded-full bg-kd-green-deep px-3 py-1 font-semibold text-white">Accept</button>
                        <button type="button" onClick={() => runAction(() => mmApi.respondJoinRequest(jr._id, "decline"), "Request declined.")} className="rounded-full border border-kd-line px-3 py-1 font-semibold">Decline</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {post.acceptedUsers?.length > 0 && (
              <div className="rounded-2xl border border-kd-line p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold">Matched Group ({post.acceptedUsers.length})</h4>
                  {post.isAccepted && post.status === "Completed" && (
                    <button
                      type="button"
                      onClick={() => runAction(() => mmApi.confirmParticipation(post._id), "Participation confirmed!")}
                      className="rounded-full bg-kd-green-deep px-4 py-1 font-semibold text-white"
                    >
                      Confirm Participation
                    </button>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {post.acceptedUsers.map((m) => (
                    <button
                      key={m.userId}
                      type="button"
                      onClick={() => onOpenProfile && onOpenProfile(m.userId)}
                      className="rounded-full bg-neutral-100 px-3 py-1 hover:bg-neutral-200"
                    >
                      {m.name} {m.confirmed ? "✓ Confirmed" : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(post.isPoster || post.isAccepted) && (
              <MatchChatBox
                messages={messages}
                onSend={(text) => runAction(() => mmApi.sendMessage(post._id, text), "")}
                onRefresh={() => mmApi.messages(post._id).then(setMessages).catch((err) => onError(err.message))}
              />
            )}

            <RatingAndReportBox
              post={post}
              currentUserId={currentUserId}
              ratings={ratings}
              onRate={(body) => runAction(() => mmApi.rateParticipant(post._id, body), "Rating submitted!")}
              onReport={(body) => runAction(() => mmApi.createReport(body), "Safety report submitted!")}
            />
          </>
        )}
      </div>
    </div>
  );
}
