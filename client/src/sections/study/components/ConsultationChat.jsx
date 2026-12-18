// This component renders a responsive 1-to-1 consultation chat thread with message history.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { idOf, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stInput, timeAgo, userIdOf } from "../utils";
import { ErrorBox, Spinner } from "./shared";

// Loads, polls, and sends private messages for an Accepted consultation.
export default function ConsultationChat({ consultation }) {
  const { user } = getStudyAuth();
  const me = userIdOf(user);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  // Fetches the latest message history for the selected consultation.
  async function loadMessages(showSpinner = false) {
    if (showSpinner) setLoading(true);
    try {
      const res = await studyApi.consultationMessages(consultation._id);
      setMessages(res.messages);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  useEffect(() => {
    loadMessages(true);
    const timer = setInterval(() => loadMessages(false), 10000);
    return () => clearInterval(timer);
  }, [consultation._id]);

  // Sends a new chat message and appends it to the thread.
  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    setError(null);
    try {
      const res = await studyApi.sendConsultationMessage(consultation._id, text);
      setMessages((prev) => [...prev, res.message]);
      setDraft("");
    } catch (err) {
      setError(err);
    } finally {
      setSending(false);
    }
  }

  const peer = idOf(consultation.seeker) === me ? consultation.helper : consultation.seeker;

  return (
    <section className={`${stCard} flex h-[520px] flex-col overflow-hidden`}>
      <header className="flex items-center justify-between gap-2 border-b border-kd-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">Chat with {peer?.name || "Participant"}</h2>
          {consultation.topic && (
            <a href={`#/topics/${consultation.topic._id}`} className="block truncate text-xs text-indigo-700 hover:underline">
              {consultation.topic.course} · {consultation.topic.title}
            </a>
          )}
        </div>
        <button type="button" onClick={() => loadMessages(false)} className={`${stBtnGhost} ${stBtnSm}`}>Refresh</button>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto bg-neutral-50/60 p-4">
        {loading && <Spinner label="Loading messages…" />}
        {!loading && messages.length === 0 && (
          <p className="py-10 text-center text-xs text-kd-mute">No messages yet. Say hello to start your consultation.</p>
        )}
        {!loading && messages.map((msg) => {
          const mine = idOf(msg.sender) === me;
          return (
            <div key={msg._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-indigo-600 text-white" : "border border-kd-line bg-white text-kd-ink"}`}>
                <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? "text-indigo-100" : "text-kd-mute"}`}>
                  {mine ? "You" : msg.sender?.name} · {timeAgo(msg.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={sendMessage} className="space-y-2 border-t border-kd-line bg-white p-3">
        <ErrorBox error={error} />
        <div className="flex gap-2">
          <input
            value={draft}
            maxLength={2000}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a message…"
            className={stInput}
          />
          <button type="submit" disabled={sending || !draft.trim()} className={stBtnPrimary}>
            {sending ? "…" : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
