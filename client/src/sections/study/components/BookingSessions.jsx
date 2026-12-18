// This screen combines the helper availability editor and the user's booked consultation sessions.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import AvailabilityEditor from "./AvailabilityEditor";
import BookingsList from "./BookingsList";
import { Breadcrumb, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

// Renders the #/bookings page for managing availability and upcoming sessions.
export default function BookingSessions() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  // Loads all booked sessions for the current user.
  async function loadBookings(msg) {
    if (msg) setNotice(msg);
    setLoading(true);
    try {
      const res = await studyApi.bookings();
      setBookings(res.bookings || []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadBookings(); }, []);

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Sessions" }]} />
      <h1 className="text-3xl font-bold tracking-tight">Sessions & Availability</h1>
      <p className="mt-1 text-sm text-kd-mute">Publish helper time slots and manage booked consultation sessions with Google Calendar sync.</p>

      <div className="mt-6"><StudyTabs active="bookings" /></div>
      {notice && <Notice className="mt-4">{notice}</Notice>}
      <ErrorBox error={error} className="mt-4" />

      <div className="mt-6 space-y-6">
        <AvailabilityEditor />
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Booked sessions ({bookings.length})</h2>
          {loading ? <Spinner /> : <BookingsList bookings={bookings} onChanged={loadBookings} />}
        </section>
      </div>
    </div>
  );
}
