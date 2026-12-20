// Module 2, feature 2: my inquiries - "Sent" (I asked) and "Received" (asked to my businesses).
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { dateText } from "../utils";
import InquiryThread from "./InquiryThread";
import StatusBadge from "./StatusBadge";

export default function InquiriesPanel({ showError, showNotice }) {
  const [box, setBox] = useState("sent");
  const [inquiries, setInquiries] = useState([]);
  const [openId, setOpenId] = useState("");

  // Load the inquiries of the chosen box.
  async function load() {
    try {
      const result = await bzApi.inquiries(box);
      setInquiries(result.inquiries);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [box]);

  if (openId) {
    return <InquiryThread inquiryId={openId} onBack={() => { setOpenId(""); load(); }} showError={showError} showNotice={showNotice} />;
  }

  return (
    <div>
      <div className="mb-4 flex gap-2">
        <button type="button" className={box === "sent" ? ui.primary : ui.button} onClick={() => setBox("sent")}>Sent by me</button>
        <button type="button" className={box === "received" ? ui.primary : ui.button} onClick={() => setBox("received")}>Received (my businesses)</button>
      </div>
      {inquiries.length === 0 && <p className={ui.muted}>No inquiries here. Open a business in Browse and press "Ask a question".</p>}
      <div className="grid gap-3">
        {inquiries.map((inquiry) => {
          const last = inquiry.messages[inquiry.messages.length - 1];
          return (
            <button key={inquiry._id} type="button" onClick={() => setOpenId(inquiry._id)} className={`${ui.card} text-left hover:border-purple-300`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{inquiry.subject}</strong>
                <StatusBadge status={inquiry.status} />
              </div>
              <p className={ui.muted}>
                {inquiry.business?.businessName}{inquiry.product ? ` · ${inquiry.product.productName}` : ""}
                {box === "received" ? ` · from ${inquiry.customer?.name || "customer"}` : ""}
              </p>
              <p className="mt-1 truncate text-sm">{last?.senderRole === "owner" ? "Owner: " : "Customer: "}{last?.message}</p>
              <p className={ui.muted}>{inquiry.messages.length} message(s) · last {dateText(inquiry.updatedAt)}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
