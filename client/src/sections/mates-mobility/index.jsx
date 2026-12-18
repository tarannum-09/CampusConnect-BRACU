// This component mounts the complete Mates & Mobility section inside CampusConnect.
import { useEffect, useState } from "react";
import { getAuth } from "../../shared/authApi";
import { mmApi } from "./api";
import { CATEGORIES } from "./constants";
import AdminModeration from "./components/AdminModeration";
import MapBoard from "./components/MapBoard";
import MessageBanner from "./components/MessageBanner";
import NotificationsPanel from "./components/NotificationsPanel";
import PostCard from "./components/PostCard";
import PostDetailModal from "./components/PostDetailModal";
import PostForm from "./components/PostForm";
import ProfilePanel from "./components/ProfilePanel";
import PublicProfileModal from "./components/PublicProfileModal";

// This function reads the current user ID from the stored JWT payload if not directly attached.
function readUserId(auth) {
  if (auth?.user?.id) return auth.user.id;
  try {
    const payload = JSON.parse(atob((auth?.token || "").split(".")[1] || ""));
    return payload.id || "";
  } catch {
    return "";
  }
}

export default function MatesMobility() {
  const auth = getAuth();
  const currentUserId = readUserId(auth);
  const isAdmin = ["admin", "campus_admin"].includes(auth?.user?.role);

  const [tab, setTab] = useState("browse");
  const [areas, setAreas] = useState([]);
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [joinedPosts, setJoinedPosts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reports, setReports] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [activePostId, setActivePostId] = useState("");
  const [profileUserId, setProfileUserId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({ category: "", date: "", area: "", maxBudget: "", minSeats: "", q: "", userArea: "BRACU Merul Badda" });

  // This function loads browse posts using the active filter controls.
  async function loadBrowse(activeFilters = filters) {
    const list = await mmApi.posts(activeFilters);
    setPosts(list);
  }

  // This function reloads user posts, notifications, profile, and admin reports.
  async function loadAll(activeFilters = filters) {
    try {
      const [areaList, myProf, browseList, mineList, joinedList, notifData] = await Promise.all([
        mmApi.areas(),
        mmApi.getProfile(),
        mmApi.posts(activeFilters),
        mmApi.posts({ scope: "mine" }),
        mmApi.posts({ scope: "joined" }),
        mmApi.notifications(),
      ]);
      setAreas(areaList);
      setProfile(myProf);
      setPosts(browseList);
      setMyPosts(mineList);
      setJoinedPosts(joinedList);
      setNotifications(notifData.notifications || []);
      setUnreadCount(notifData.unreadCount || 0);
      if (isAdmin) setReports(await mmApi.reports());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll(filters);
  }, []);

  // This function updates browse filters and reloads matching active posts.
  async function applyFilters(next) {
    setFilters(next);
    try {
      await loadBrowse(next);
    } catch (err) {
      setError(err.message);
    }
  }

  // This function runs an async Mates & Mobility action with uniform error handling.
  async function runMmAction(task, successText) {
    setError("");
    try {
      await task();
      if (successText) setNotice(successText);
      await loadAll(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  // This function closes a post and refreshes lists with error handling.
  function handleClosePost(id) {
    return runMmAction(() => mmApi.closePost(id), "Post closed.");
  }

  // This function deletes a post and refreshes lists with error handling.
  function handleDeletePost(id) {
    return runMmAction(() => mmApi.deletePost(id), "Post deleted.");
  }

  // This function saves a new or edited mate request and refreshes lists.
  async function handleSavePost(payload) {
    setError("");
    try {
      if (editingPost) {
        await mmApi.updatePost(editingPost._id, payload);
        setNotice("Mate request updated.");
        setEditingPost(null);
      } else {
        await mmApi.createPost(payload);
        setNotice("Mate request published.");
      }
      setTab("browse");
      await loadAll(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  const navBtn = (id) => `min-h-10 rounded-full px-4 py-1.5 text-sm font-semibold ${tab === id ? "bg-kd-green-deep text-white" : "border border-kd-line bg-white text-kd-ink"}`;

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-kd-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <a href="/dashboard" className="text-xs font-semibold text-kd-green-deep hover:underline">← Back to CampusConnect</a>
            <h1 className="text-2xl font-bold">Mates & Mobility</h1>
          </div>
          <nav className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab("browse")} className={navBtn("browse")}>Browse</button>
            <button type="button" onClick={() => setTab("map")} className={navBtn("map")}>Map View</button>
            <button type="button" onClick={() => { setEditingPost(null); setTab("create"); }} className={navBtn("create")}>+ Post Request</button>
            <button type="button" onClick={() => setTab("mine")} className={navBtn("mine")}>My Matches</button>
            <button type="button" onClick={() => setTab("notifications")} className={navBtn("notifications")}>
              Alerts {unreadCount > 0 ? `(${unreadCount})` : ""}
            </button>
            <button type="button" onClick={() => setTab("profile")} className={navBtn("profile")}>Profile</button>
            {isAdmin && <button type="button" onClick={() => setTab("admin")} className={navBtn("admin")}>Moderation</button>}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <MessageBanner tone="error" text={error} onClear={() => setError("")} />
        <MessageBanner tone="success" text={notice} onClear={() => setNotice("")} />

        {tab === "browse" && (
          <>
            <section className="grid gap-3 rounded-3xl border border-kd-line bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
              <input placeholder="Search title or place" value={filters.q} onChange={(e) => applyFilters({ ...filters, q: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm" />
              <select value={filters.category} onChange={(e) => applyFilters({ ...filters, category: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm">
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="date" value={filters.date} onChange={(e) => applyFilters({ ...filters, date: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm" />
              <input placeholder="Filter area" value={filters.area} onChange={(e) => applyFilters({ ...filters, area: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm" />
              <input type="number" min="0" placeholder="Max budget (Tk)" value={filters.maxBudget} onChange={(e) => applyFilters({ ...filters, maxBudget: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm" />
              <input type="number" min="1" placeholder="Min seats left" value={filters.minSeats} onChange={(e) => applyFilters({ ...filters, minSeats: e.target.value })} className="min-h-10 rounded-xl border border-kd-line px-3 text-sm" />
            </section>

            <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onOpen={(p) => setActivePostId(p._id)}
                  onOpenProfile={(uid) => setProfileUserId(uid)}
                  onEdit={(p) => { setEditingPost(p); setTab("create"); }}
                  onClose={handleClosePost}
                  onDelete={handleDeletePost}
                />
              ))}
              {posts.length === 0 && (
                <p className="rounded-3xl border border-kd-line bg-white p-8 text-center text-sm text-kd-mute md:col-span-2 lg:col-span-3">
                  No active mate requests found. Try clearing filters or create a new request.
                </p>
              )}
            </section>
          </>
        )}

        {tab === "map" && (
          <MapBoard
            posts={posts}
            areas={areas}
            userArea={filters.userArea}
            onChangeUserArea={(userArea) => applyFilters({ ...filters, userArea })}
            onOpenPost={(p) => setActivePostId(p._id)}
          />
        )}

        {tab === "create" && (
          <PostForm
            areas={areas}
            initialPost={editingPost}
            onSubmit={handleSavePost}
            onCancel={() => { setEditingPost(null); setTab("browse"); }}
          />
        )}

        {tab === "mine" && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Posts You Created ({myPosts.length})</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {myPosts.map((p) => (
                  <PostCard
                    key={p._id}
                    post={p}
                    onOpen={(item) => setActivePostId(item._id)}
                    onOpenProfile={(uid) => setProfileUserId(uid)}
                    onEdit={(item) => { setEditingPost(item); setTab("create"); }}
                    onClose={async (id) => { await mmApi.closePost(id); setNotice("Post closed."); loadAll(filters); }}
                    onDelete={async (id) => { await mmApi.deletePost(id); setNotice("Post deleted."); loadAll(filters); }}
                  />
                ))}
              </div>
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Meetups You Joined ({joinedPosts.length})</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {joinedPosts.map((p) => <PostCard key={p._id} post={p} onOpen={(item) => setActivePostId(item._id)} onOpenProfile={(uid) => setProfileUserId(uid)} />)}
              </div>
            </section>
          </div>
        )}

        {tab === "notifications" && (
          <NotificationsPanel
            notifications={notifications}
            onMarkRead={(id) => runMmAction(() => mmApi.markRead(id), "")}
            onMarkAllRead={() => runMmAction(() => mmApi.markAllRead(), "All notifications marked as read.")}
          />
        )}

        {tab === "profile" && (
          <ProfilePanel
            profile={profile}
            areas={areas}
            onSave={(body) => runMmAction(() => mmApi.saveProfile(body), "Matching profile saved.")}
          />
        )}

        {tab === "admin" && isAdmin && (
          <AdminModeration
            reports={reports}
            onResolve={(id, action, resolutionNote) =>
              runMmAction(() => mmApi.resolveReport(id, { action, resolutionNote }), "Report updated.")
            }
          />
        )}
      </main>

      <PostDetailModal
        postId={activePostId}
        currentUserId={currentUserId}
        onClose={() => setActivePostId("")}
        onOpenProfile={(uid) => setProfileUserId(uid)}
        onRefresh={() => loadAll(filters)}
        onNotice={(msg) => setNotice(msg)}
        onError={(msg) => setError(msg)}
      />

      <PublicProfileModal
        userId={profileUserId}
        onClose={() => setProfileUserId("")}
      />
    </div>
  );
}
