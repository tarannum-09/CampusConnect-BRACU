// Module 2, feature 2: send a question to a business owner, optionally about one item.
import { useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";

export default function InquiryForm({ business, products, onSent, showError }) {
  const [productId, setProductId] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Send the inquiry; the owner gets it in "Inquiries > Received" and by email.
  async function submit(event) {
    event.preventDefault();
    setSending(true);
    try {
      const result = await bzApi.sendInquiry({ businessId: business._id, productId, subject, message });
      onSent(`${result.message}. Follow the replies in the Inquiries tab.`);
    } catch (error) {
      showError(error.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${ui.card} mb-4 grid gap-3`}>
      <h3 className="font-bold">Ask {business.businessName}</h3>
      <label className={ui.label}>About an item (optional)
        <select className={ui.input} value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">General question</option>
          {products.map((product) => <option key={product._id} value={product._id}>{product.productName}</option>)}
        </select>
      </label>
      <label className={ui.label}>Subject
        <input className={ui.input} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} placeholder="For example: custom order for 20 pieces" />
      </label>
      <label className={ui.label}>Message *
        <textarea className={ui.input} rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} required />
      </label>
      <button className={`${ui.primary} justify-self-start`} disabled={sending}>{sending ? "Sending..." : "Send question"}</button>
    </form>
  );
}
