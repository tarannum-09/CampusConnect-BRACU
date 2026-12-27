// This screen shows one Study topic, inline applicant selection, answers, and mutual ratings.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { isOwner, isSelectedHelper, stBtnGhost, stBtnPrimary, stCard, stChip, taka, timeAgo } from "../utils";
import AnswerForm from "./AnswerForm";
import AnswerItem from "./AnswerItem";
import ApplyModal from "./ApplyModal";
import EscrowPanel from "./EscrowPanel";
import ProfileTrigger from "./ProfileTrigger";
import QuoteForm from "./QuoteForm";
import RatingPanel from "./RatingPanel";
import { Avatar, Breadcrumb, CourseChip, Empty, ErrorBox, Notice, Spinner, StatusPill, TrustPill, TypePill, UrgencyTag } from "./shared";
import TopicApplicants from "./TopicApplicants";
import TopicQuotes from "./TopicQuotes";
import TopicSidebar from "./TopicSidebar";

// Checks whether the current viewer can post an answer under Paid/Unpaid rules.
function checkCanAnswer(topic, mine, selected, hasAccepted) {
  if (mine || ["Closed", "Completed", "Refunded"].includes(topic.status)) return false;
  if (topic.requestType === "Paid") return selected;
  return !hasAccepted || selected;
}

// Renders the full Study topic thread, inline applicant picker, answers, and sidebar.
export default function TopicDetail({ id, paymentResult }) {
  const { user } = getStudyAuth();
  const [topic, setTopic] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answersMeta, setAnswersMeta] = useState({ total: 0, locked: false, lockedMessage: "" });
  const [ratingsInfo, setRatingsInfo] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [applyOpen, setApplyOpen] = useState(false);

  // Loads topic details, answers, and mutual ratings.
  async function loadAll(msg) {
    if (msg) setNotice(msg);
    try {
      const [tRes, aRes, rRes] = await Promise.all([studyApi.topic(id), studyApi.answers(id), studyApi.topicRatings(id).catch(() => null)]);
      setTopic(tRes.topic);
      setAnswers(aRes.answers || []);
      setAnswersMeta({ total: aRes.total ?? (aRes.answers || []).length, locked: Boolean(aRes.locked), lockedMessage: aRes.lockedMessage || "" });
      setRatingsInfo(rRes);
      setError(null);
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => { loadAll(); }, [id]);
  if (error && !topic) return <ErrorBox error={error} />;
  if (!topic) return <Spinner />;

  const mine = isOwner(topic, user);
  const selected = isSelectedHelper(topic, user);
  const isPaid = topic.requestType === "Paid";
  const hasAccepted = (topic.selectedHelpers || []).length > 0;
  const active = !["Resolved", "Closed", "Completed", "Refunded"].includes(topic.status);
  const editable = ["Open", "In progress"].includes(topic.status);
  const canAnswer = checkCanAnswer(topic, mine, selected, hasAccepted);

  // Toggles bookmark status for this topic.
  async function toggleBookmark() {
    try {
      const res = await studyApi.toggleBookmark(topic._id);
      setTopic((prev) => ({ ...prev, isBookmarked: res.bookmarked }));
    } catch (err) { setError(err); }
  }

  // Deletes a non-resolved topic owned by the current user.
  async function removeTopic() {
    if (!window.confirm("Delete this topic and all its answers?")) return;
    try {
      await studyApi.deleteTopic(topic._id);
      window.location.hash = "#/?tab=mine";
    } catch (err) { setError(err); }
  }

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, mine ? { label: "My topics", to: "#/?tab=mine" } : { label: "Topics", to: "#/" }, { label: "Topic" }]} />
      {notice && <Notice className="mt-3">{notice}</Notice>}
      <ErrorBox error={error} className="mt-3" />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <article className={`${stCard} p-5 sm:p-6`}>
            <div className="flex items-start gap-2">
              <div className="flex flex-wrap gap-1.5">
                <CourseChip code={topic.course} /><TypePill type={topic.requestType} budget={topic.budget} agreedPrice={topic.agreedPrice} /><StatusPill status={topic.status} />
                <span className={`${stChip} bg-neutral-100 text-kd-mute`}>{topic.category}</span>
              </div>
              <button type="button" onClick={toggleBookmark} className={`ml-auto text-sm font-semibold ${topic.isBookmarked ? "text-indigo-600" : "text-gray-400 hover:text-kd-ink"}`}>
                {topic.isBookmarked ? "★ Saved" : "☆ Save"}
              </button>
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight">{topic.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="flex items-center gap-2">
                <ProfileTrigger user={topic.author} topicId={topic._id}>
                  <Avatar name={topic.author?.name} />
                  <span className="font-medium">{topic.author?.name || "Anonymous"}</span>
                </ProfileTrigger>
                {topic.author?.trustScore !== undefined && <TrustPill score={topic.author.trustScore} label={topic.author.trustLabel} />}
              </span>
              <span className="text-xs text-kd-mute">{timeAgo(topic.createdAt)}</span><UrgencyTag urgency={topic.urgency} />
            </div>
            {topic.anonymous && <p className="mt-2 text-xs text-kd-mute">{topic.author?.visibility || "Posted anonymously"}</p>}
            <p className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-gray-800">{topic.description}</p>
            {topic.tags?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{topic.tags.map((t) => <a key={t} href={`#/?tag=${encodeURIComponent(t)}`} className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs text-kd-mute hover:text-kd-ink">#{t}</a>)}</div>}
            {topic.attachments?.length > 0 && (
              <div className="mt-5 border-t border-kd-line pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Attachments</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {topic.attachments.map((att, idx) => <a key={idx} href={att.url} target="_blank" rel="noreferrer" className="rounded-xl border border-kd-line p-3 hover:border-indigo-500"><span className="block truncate text-sm font-medium">{att.name}</span><span className="block truncate text-xs text-kd-mute">{att.url}</span></a>)}
                </div>
              </div>
            )}
            {isPaid && <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5 text-sm"><span>Budget <b>{taka(topic.budget)}</b></span>{topic.agreedPrice > 0 && <span>Agreed <b>{taka(topic.agreedPrice)}</b></span>}<span>Min. trust <b>{topic.minTrust ? `${topic.minTrust}+` : "Any"}</b></span></div>}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-kd-line pt-4">
              {mine && !isPaid && active && <a href={`#/topics/${topic._id}/applicants`} className={stBtnPrimary}>Review applicants</a>}
              {mine && editable && <a href={`#/topics/${topic._id}/edit`} className={stBtnGhost}>Edit</a>}
              {mine && ["Open", "In progress", "Closed"].includes(topic.status) && <button type="button" onClick={removeTopic} className={`${stBtnGhost} text-red-600`}>Delete</button>}
              {!mine && !isPaid && active && !hasAccepted && <button type="button" onClick={() => setApplyOpen(true)} className={stBtnPrimary}>I can help</button>}
              {!mine && selected && <span className={`${stChip} bg-emerald-50 py-1.5 text-emerald-700`}>You were accepted as the helper</span>}
            </div>
          </article>

          {isPaid && <EscrowPanel topic={topic} mine={mine} selected={selected} paymentResult={paymentResult} onChanged={loadAll} />}
          {mine && isPaid && <TopicQuotes topicId={topic._id} topicStatus={topic.status} onAccepted={loadAll} />}
          {mine && !isPaid && <TopicApplicants topicId={topic._id} hasAccepted={hasAccepted || !active} onAccepted={loadAll} />}
          {!mine && isPaid && <QuoteForm topic={topic} onQuoted={loadAll} />}
          {!mine && active && hasAccepted && !selected && <Notice>A helper has been accepted for this topic. Only the accepted helper can post answers now.</Notice>}
          {canAnswer && <AnswerForm topicId={topic._id} resolved={topic.status === "Resolved"} onPosted={(answer, msg) => { setAnswers((list) => [...list, answer]); setAnswersMeta((m) => ({ ...m, total: m.total + 1 })); setTopic((t) => ({ ...t, answersCount: (t.answersCount || 0) + 1, status: t.status === "Open" ? "In progress" : t.status })); setNotice(msg); }} />}

          <section>
            <h2 className="text-lg font-semibold">{answersMeta.total} answer{answersMeta.total === 1 ? "" : "s"}</h2>
            <div className="mt-3 space-y-3">
              {answersMeta.locked && (
                <div className={`${stCard} border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-950`}>
                  <p className="font-semibold">
                    {answersMeta.total > 0 ? `${answersMeta.total} answer${answersMeta.total === 1 ? "" : "s"} hidden until unlocked` : "Answers locked"}
                  </p>
                  <p className="mt-1 text-xs text-amber-900">{answersMeta.lockedMessage}</p>
                </div>
              )}
              {!answersMeta.locked && answers.length === 0 && (
                <Empty title="No answers yet">
                  {isPaid && !mine ? "Submit a quote and get accepted to answer this paid topic." : "Be the first helper to answer."}
                </Empty>
              )}
              {!answersMeta.locked && answers.length > 0 && answers.map((ans) => <AnswerItem key={ans._id} answer={ans} topicId={topic._id} topicStatus={topic.status} isPaid={isPaid} isTopicOwner={mine} onChanged={loadAll} />)}
            </div>
          </section>

          {["Resolved", "Completed"].includes(topic.status) && <RatingPanel topicId={topic._id} ratingsInfo={ratingsInfo} onRated={() => loadAll()} />}
        </div>

        <TopicSidebar topic={topic} />
      </div>

      {applyOpen && <ApplyModal topic={topic} onClose={() => setApplyOpen(false)} onApplied={(msg) => { setApplyOpen(false); setNotice(`${msg}. The poster can now accept one helper.`); }} />}
    </div>
  );
}
