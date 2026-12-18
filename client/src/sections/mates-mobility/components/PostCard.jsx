// This component displays one Mates & Mobility post summary card with match score and actions.
import { CATEGORY_STYLE, STATUS_STYLE } from "../constants";

export default function PostCard({ post, onOpen, onOpenProfile, onEdit, onClose, onDelete }) {
  const catStyle = CATEGORY_STYLE[post.category] || "bg-neutral-50 text-kd-ink border-kd-line";
  const statusStyle = STATUS_STYLE[post.status] || "bg-neutral-100 text-kd-mute";

  return (
    <article className="flex flex-col justify-between rounded-3xl border border-kd-line bg-white p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${catStyle}`}>{post.category}</span>
          <div className="flex items-center gap-2">
            {post.isPoster ? (
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-kd-ink">
                Your post
              </span>
            ) : (
              post.matchScore !== undefined && (
                <span className="rounded-full bg-kd-green-tint px-3 py-1 text-xs font-semibold text-kd-green-deep">
                  {post.matchScore}% match
                </span>
              )
            )}
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle}`}>{post.status}</span>
          </div>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug">{post.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-kd-mute">{post.purpose}</p>

        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-neutral-50 p-3 text-xs">
          <div>
            <dt className="text-kd-mute">Area</dt>
            <dd className="font-semibold">{post.area}</dd>
          </div>
          <div>
            <dt className="text-kd-mute">When</dt>
            <dd className="font-semibold">{post.eventDate} · {post.eventTime}</dd>
          </div>
          <div>
            <dt className="text-kd-mute">{post.category === "Roommate" ? "Room Type" : "Budget"}</dt>
            <dd className="font-semibold">{post.category === "Roommate" ? "TARC / 4-member" : `${post.budget} Tk`}</dd>
          </div>
          <div>
            <dt className="text-kd-mute">Seats left</dt>
            <dd className="font-semibold">{post.seatsLeft} / {post.seatsNeeded}</dd>
          </div>
          {post.distanceKm !== null && post.distanceKm !== undefined && (
            <div className="col-span-2">
              <dt className="text-kd-mute">Distance from your area</dt>
              <dd className="font-semibold text-kd-green-deep">{post.distanceKm} km away</dd>
            </div>
          )}
        </dl>

        <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-kd-mute">
          <button
            type="button"
            onClick={() => onOpenProfile && onOpenProfile(post.posterId)}
            className="rounded-full bg-neutral-100 px-2.5 py-1 font-medium hover:bg-neutral-200"
          >
            By {post.posterName}
          </button>
          {post.posterRating?.ratingCount > 0 && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-900">
              ★ {post.posterRating.avgRating} ({post.posterRating.ratingCount})
            </span>
          )}
          <span className="rounded-full bg-neutral-100 px-2.5 py-1">Pref: {post.genderPreference}</span>
          {post.department && <span className="rounded-full bg-neutral-100 px-2.5 py-1">{post.department}</span>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-kd-line pt-3">
        <button
          type="button"
          onClick={() => onOpen(post)}
          className="min-h-9 flex-1 rounded-full bg-kd-green-deep px-4 py-1.5 text-xs font-semibold text-white"
        >
          {post.isPoster ? "Manage Post" : "View & Match"}
        </button>
        {post.isPoster && post.status !== "Completed" && (
          <button
            type="button"
            onClick={() => onEdit(post)}
            className="min-h-9 rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold"
          >
            Edit
          </button>
        )}
        {post.isPoster && (post.status === "Open" || post.status === "Full") && (
          <button
            type="button"
            onClick={() => onClose(post._id)}
            className="min-h-9 rounded-full border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900"
          >
            Close
          </button>
        )}
        {post.isPoster && (
          <button
            type="button"
            onClick={() => onDelete(post._id)}
            className="min-h-9 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-kd-red-deep"
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
