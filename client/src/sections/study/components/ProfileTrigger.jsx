// This wrapper turns any non-anonymous user avatar or name into a clickable profile modal trigger.
import { useState } from "react";
import { idOf } from "../utils";
import UserProfileModal from "./UserProfileModal";

// Opens UserProfileModal when clicked if the user has a valid id (keeps Anonymous plain).
export default function ProfileTrigger({ user, topicId, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const uid = user && user._id ? idOf(user) : "";

  if (!uid) return <span className={className}>{children}</span>;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title={`View ${user.name || "user"}'s profile, trust rating & consultation options`}
        className={`inline-flex cursor-pointer items-center gap-2 text-left hover:text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-600/30 rounded-lg ${className}`}
      >
        {children}
      </button>
      {open && <UserProfileModal userId={uid} initialUser={user} topicId={topicId} onClose={() => setOpen(false)} />}
    </>
  );
}
