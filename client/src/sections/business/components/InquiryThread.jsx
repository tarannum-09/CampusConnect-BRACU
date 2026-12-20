// Module 2, feature 2: one inquiry thread - all messages, a reply box and a Close button.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { dateText } from "../utils";
import StatusBadge from "./StatusBadge";

export default function InquiryThread({ inquiryId, onBack, showError, showNotice }) {
  const [inquiry, setInquiry] = useState(null);
  const [myRole, setMyRole] = useState("customer");
  const [reply, setReply] = useState("");

  // Load the full thread.
  async function load() {
    try {
      const result = await bzApi.inquiry(inquiryId);
      setInquiry(result.inquiry);
      setMyRole(result.myRole);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [inquiryId]);

  // Send my reply and reload the thread.
  async function sendReply(event) {
    event.preventDefault();
    try {
      await bzApi.reply(inquiryId, reply);
      setReply("");
      load();
    } catch (error) {
      showError(error.message);
    }
  }

  // Close the thread so nobody can reply any more.
  async function close() {
    try {
      const result = await bzApi.closeInquiry(inquiryId);
      showNotice(result.message);
      load();
    } catch (error) {
      showError(error.message);
    }
  }

  if (!inquiry) return <p className={ui.muted}>Loading...</p>;
  return (
    <div>
      <button type="button" className={`${ui.button} mb-4`} onClick={onBack}>← All inquiries</button>
      <div className={`${ui.card} mb-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl text-stone-900">{inquiry.subject}</h2>
          <StatusBadge status={inquiry.status} />
        </div>
        <p className={ui.muted}>{inquiry.business?.businessName}{inquiry.product ? ` · ${inquiry.product.productName}` : ""} · customer: {inquiry.customer?.name}</p>
      </div>
      <div className="mb-3 grid gap-2">
        {inquiry.messages.map((item) => {
          const mine = item.senderRole === myRole;
          return (
            <div key={item._id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${mine ? "justify-self-end bg-[#b5482f] text-white" : "justify-self-start bg-stone-100"}`}>
              <p className="text-xs font-semibold opacity-80">{item.sender?.name || item.senderRole} ({item.senderRole}) · {dateText(item.sentAt)}</p>
              <p className="mt-1 whitespace-pre-wrap">{item.message}</p>
            </div>
          );
        })}
      </div>
      {inquiry.status === "open" ? (
        <form onSubmit={sendReply} className="flex flex-wrap gap-2">
          <input className={`${ui.input} mt-0 flex-1`} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply" maxLength={2000} required />
          <button className={ui.primary}>Reply</button>
          <button type="button" className={ui.button} onClick={close}>Close inquiry</button>
        </form>
      ) : (
        <p className={ui.muted}>This inquiry is closed.</p>
      )}
    </div>
  );
}
