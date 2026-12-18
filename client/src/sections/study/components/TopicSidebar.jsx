// This component renders the right-rail helper trust card and topic metadata on TopicDetail.
import { courseName, stCard } from "../utils";
import HelperCard from "./HelperCard";

// Displays either the accepted helper's trust card or guidance, plus topic metadata.
export default function TopicSidebar({ topic }) {
  const isPaid = topic.requestType === "Paid";
  const courseLabel = courseName(topic.course) ? `${topic.course} · ${courseName(topic.course)}` : topic.course;
  const rows = [
    ["Course", courseLabel],
    ["Category", topic.category],
    ["Urgency", topic.urgency],
    ["Answers", topic.answersCount || 0],
    ["Bookmarked by", topic.bookmarksCount || 0],
  ];

  return (
    <aside className="space-y-4">
      {topic.selectedHelpers?.length > 0 ? (
        topic.selectedHelpers.map((helper) => <HelperCard key={helper._id} helper={helper} claimed={topic.claimedBy?._id === helper._id} topicId={topic._id} />)
      ) : (
        <div className={`${stCard} p-5`}>
          <h3 className="font-semibold">No helper accepted yet</h3>
          <p className="mt-1.5 text-sm text-kd-mute">
            {isPaid ? "Submit a quote; the poster compares quotes and assigns one helper." : "Anyone can answer right now, or apply so the poster can pick one helper."}
          </p>
        </div>
      )}

      <div className={`${stCard} p-5 text-sm`}>
        <h3 className="font-semibold">About this topic</h3>
        <dl className="mt-3 space-y-2">
          {rows.map(([key, val]) => (
            <div key={key} className="flex justify-between gap-4">
              <dt className="text-kd-mute">{key}</dt>
              <dd className="text-right font-medium">{val}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
