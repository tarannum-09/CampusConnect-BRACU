// This screen lists incoming/outgoing private consultations and hosts the 1-to-1 chat panel.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { idOf, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, timeAgo, userIdOf } from "../utils";
import ConsultationChat from "./ConsultationChat";
import ProfileTrigger from "./ProfileTrigger";
import SlotBookingModal from "./SlotBookingModal";
import { Breadcrumb, CourseChip, Empty, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

const STATUS_STYLES = {
  Pending: "bg-amber-50 text-amber-800",
  Accepted: "bg-emerald-50 text-emerald-700",
  Declined: "bg-red-50 text-red-700",
  Closed: "bg-gray-100 text-gray-600",
};

// Displays the user's consultations, accept/decline helper controls, and active 1-to-1 chat.
export default function Consultations() {
  const { user } = getStudyAuth();
  const me = userIdOf(user);
  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [bookingFor, setBookingFor] = useState(null);
  const [view, setView] = useState("all");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  // Loads consultations where the logged-in user is seeker or helper.
  async function loadConsultations(msg) {
    if (msg) setNotice(msg);
    setLoading(true);
    try {
      const res = await studyApi.consultations();
      setItems(res.consultations);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadConsultations(); }, []);

  // Lets the helper accept or decline a Pending consultation request.
  async function respond(id, action) {
    try {
      const res = await studyApi.respondConsultation(id, action);
      await loadConsultations(res.message);
      if (action === "accept") setActiveId(id);
    } catch (err) {
      setError(err);
    }
  }

  const filtered = items.filter((item) => {
    if (view === "incoming") return idOf(item.helper) === me;
    if (view === "outgoing") return idOf(item.seeker) === me;
    return true;
  });
  const active = items.find((item) => item._id === activeId && item.status === "Accepted");

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Consultations" }]} />
      <h1 className="text-3xl font-bold tracking-tight">Private Consultations</h1>
      <p className="mt-1 text-sm text-kd-mute">Manage incoming and outgoing consultation requests and chat 1-to-1 once accepted.</p>

      <div className="mt-6"><StudyTabs active="consultations" /></div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[["all", "All"], ["incoming", "Incoming"], ["outgoing", "Outgoing"]].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setView(key)} className={`${stBtnGhost} ${stBtnSm} ${view === key ? "border-kd-ink bg-kd-ink text-white hover:bg-kd-ink" : ""}`}>{label}</button>
        ))}
      </div>

      {notice && <Notice className="mt-4">{notice}</Notice>}
      <ErrorBox error={error} className="mt-4" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="min-w-0 space-y-3">
          {loading && <Spinner />}
          {!loading && filtered.length === 0 && (
            <Empty title="No consultation requests">Open a topic with a helper and click &ldquo;Request Consultation&rdquo; to start.</Empty>
          )}
          {!loading && filtered.map((c) => {
            const isHelper = idOf(c.helper) === me;
            const peer = isHelper ? c.seeker : c.helper;
            return (
              <article key={c._id} className={`${stCard} space-y-2.5 p-4 ${activeId === c._id ? "ring-2 ring-indigo-600/30" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`${stChip} ${STATUS_STYLES[c.status] || STATUS_STYLES.Closed}`}>{c.status}</span>
                    <span className="text-xs text-kd-mute">{isHelper ? "From" : "To"}{" "}
                      <ProfileTrigger user={peer} topicId={c.topic?._id}>
                        <b>{peer?.name || "User"}</b>
                      </ProfileTrigger>
                    </span>
                  </div>
                  <span className="text-xs text-kd-mute">{timeAgo(c.createdAt)}</span>
                </div>
                {c.topic && (
                  <a href={`#/topics/${c.topic._id}`} className="inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline">
                    <CourseChip code={c.topic.course} />
                    <span>{c.topic.title}</span>
                  </a>
                )}
                <p className="text-sm text-gray-800">{c.message}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {isHelper && c.status === "Pending" && (
                    <>
                      <button type="button" onClick={() => respond(c._id, "accept")} className={`${stBtnPrimary} ${stBtnSm}`}>Accept</button>
                      <button type="button" onClick={() => respond(c._id, "decline")} className={`${stBtnGhost} ${stBtnSm} text-red-600`}>Decline</button>
                    </>
                  )}
                  {c.status === "Accepted" && (
                    <>
                      <button type="button" onClick={() => setActiveId(c._id)} className={`${stBtnGhost} ${stBtnSm}`}>
                        {activeId === c._id ? "Chat Open" : "Open Chat"}
                      </button>
                      {!isHelper && (
                        <button type="button" onClick={() => setBookingFor(c)} className={`${stBtnPrimary} ${stBtnSm}`}>Book Slot</button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <div className="min-w-0">
          {active ? (
            <ConsultationChat consultation={active} />
          ) : (
            <Empty title="Select an accepted consultation">Open an accepted request on the left to view history and chat 1-to-1.</Empty>
          )}
        </div>
      </div>
      {bookingFor && (
        <SlotBookingModal
          helper={bookingFor.helper}
          consultationId={bookingFor._id}
          onClose={() => setBookingFor(null)}
          onBooked={(msg) => { setBookingFor(null); setNotice(`${msg}. View it under Sessions.`); }}
        />
      )}
    </div>
  );
}
