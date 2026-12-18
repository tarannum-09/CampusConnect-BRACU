// This component renders in-app and SMS notification channel toggles and phone settings.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stBtnSm, stCard, stInput } from "../utils";
import { ErrorBox, Notice, Spinner, Toggle } from "./shared";

// Renders the notification preferences card for toggling in-app and SMS channels.
export default function NotificationPrefs() {
  const [prefs, setPrefs] = useState({ inApp: true, sms: false });
  const [phone, setPhone] = useState("");
  const [smsConfigured, setSmsConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    let live = true;
    studyApi.notificationPrefs()
      .then((res) => {
        if (!live) return;
        setPrefs(res.preferences || { inApp: true, sms: false });
        setPhone(res.phone || "");
        setSmsConfigured(Boolean(res.smsConfigured));
      })
      .catch((err) => { if (live) setError(err); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  // Saves the updated channel toggles and phone number to StProfile.
  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError(null);
    try {
      const res = await studyApi.saveNotificationPrefs({ inApp: prefs.inApp, sms: prefs.sms, phone });
      setPrefs(res.preferences);
      setPhone(res.phone || "");
      setSmsConfigured(Boolean(res.smsConfigured));
      setNotice(res.message || "Preferences saved.");
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading preferences…" />;

  return (
    <form onSubmit={handleSave} className={`${stCard} space-y-5 p-5`}>
      <div>
        <h2 className="text-base font-semibold">Notification channels</h2>
        <p className="mt-0.5 text-sm text-kd-mute">Turn Study Section alerts on or off for each delivery channel.</p>
      </div>
      {notice && <Notice>{notice}</Notice>}
      <ErrorBox error={error} />

      <div className="flex items-center justify-between gap-4 border-b border-kd-line pb-4">
        <div>
          <p className="text-sm font-medium">In-app notifications</p>
          <p className="text-xs text-kd-mute">Store alerts inside your Study Notifications inbox.</p>
        </div>
        <Toggle checked={prefs.inApp} onChange={(val) => setPrefs((p) => ({ ...p, inApp: val }))} label="Toggle in-app notifications" />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">SMS notifications</p>
            <p className="text-xs text-kd-mute">Receive text alerts via the configured ST_SMS_* provider.</p>
          </div>
          <Toggle checked={prefs.sms} onChange={(val) => setPrefs((p) => ({ ...p, sms: val }))} label="Toggle SMS notifications" />
        </div>
        {!smsConfigured && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            SMS gateway credentials (ST_SMS_API_URL / ST_SMS_API_KEY) are not set on the server; SMS attempts will be logged as skipped_disabled.
          </p>
        )}
        <div>
          <label htmlFor="st-sms-phone" className="mb-1 block text-xs font-medium text-kd-mute">Mobile number (optional unless SMS is on)</label>
          <input id="st-sms-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+8801700000000" className={stInput} />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={`${stBtnPrimary} ${stBtnSm}`}>
          {saving ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </form>
  );
}
