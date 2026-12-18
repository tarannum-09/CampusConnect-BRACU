// This component renders the private match group chat for accepted Mates & Mobility participants.
import { useState } from "react";

export default function MatchChatBox({ messages, onSend, onRefresh }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  // This function sends one private chat message to the matched group.
  async function handleSend(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await onSend(text.trim());
      setText("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-kd-line bg-neutral-50 p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-bold">Private Match Group Chat</h4>
        {onRefresh && (
          <button type="button" onClick={onRefresh} className="rounded-full border border-kd-line bg-white px-3 py-1 text-[11px] font-semibold">
            Refresh
          </button>
        )}
      </div>
      <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-kd-line bg-white p-3">
        {messages.length === 0 && <p className="text-xs text-kd-mute">No messages yet. Say hello to coordinate your meetup.</p>}
        {messages.map((msg) => (
          <div key={msg._id} className="rounded-xl bg-neutral-50 px-3 py-2 text-xs">
            <span className="font-bold">{msg.senderName}: </span>
            <span>{msg.text}</span>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message your matched group..."
          className="min-h-9 flex-1 rounded-xl border border-kd-line bg-white px-3 text-xs"
        />
        <button disabled={sending} className="rounded-full bg-kd-green-deep px-4 py-1.5 text-xs font-semibold text-white">
          Send
        </button>
      </form>
    </div>
  );
}
