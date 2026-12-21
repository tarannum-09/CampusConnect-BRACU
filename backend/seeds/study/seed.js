// This seed adds sample resolved topics and curated resources when SEED_ST=true.
import { User } from "../../models/user.model.js";
import { StAnswer } from "../../models/study/answer.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StResource } from "../../models/study/resource.model.js";
import { StTopic } from "../../models/study/topic.model.js";

// Seeds sample resolved topics when st_topics is empty.
async function seedTopics(seeker, helper) {
  if ((await StTopic.countDocuments()) > 0) return;

  const samples = [
    {
      title: "Shortest path with negative edges: why Dijkstra fails and when to use Bellman-Ford",
      description: "My Dijkstra gives wrong distances on a graph with one negative edge. Why does it break and what should I use instead?",
      course: "CSE221",
      category: "Concept",
      tags: ["dijkstra", "shortest-path", "graphs"],
      answerBody: "Dijkstra assumes once a node is popped its distance is final. Use Bellman-Ford (O(VE)) when negative edges exist.",
    },
    {
      title: "Normalization: is my 3NF decomposition of the library schema lossless?",
      description: "I decomposed R(ISBN, title, author, member_id, member_name, due) into Books, Members and Loans. Is the join lossless?",
      course: "CSE370",
      category: "Lab",
      tags: ["normalization", "3nf", "databases"],
      answerBody: "Yes. A binary decomposition is lossless when common attributes form a key of at least one side.",
    },
  ];

  for (const item of samples) {
    const topic = await StTopic.create({
      title: item.title,
      description: item.description,
      course: item.course,
      category: item.category,
      tags: item.tags,
      author: seeker._id,
      selectedHelpers: [helper._id],
      claimedBy: helper._id,
      claimedAt: new Date(),
      status: "Resolved",
      resolvedAt: new Date(),
      answersCount: 1,
    });
    const best = await StAnswer.create({
      topic: topic._id,
      author: helper._id,
      body: item.answerBody,
      upvotes: [seeker._id],
      upvoteCount: 1,
      isBest: true,
    });
    topic.bestAnswer = best._id;
    await topic.save();
  }
}

// Seeds curated notes and past questions when st_resources is empty.
async function seedResources(owner) {
  if ((await StResource.countDocuments()) > 0) return;

  const items = [
    {
      title: "CSE221 Graph Traversal & Shortest Path Notes",
      course: "CSE221",
      resourceType: "Notes",
      semester: "Fall 2025",
      description: "BFS, DFS, Dijkstra, Bellman-Ford, and Floyd-Warshall comparison with time complexity summary.",
      url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
    },
    {
      title: "CSE370 Midterm Past Question & Normalization Practice",
      course: "CSE370",
      resourceType: "Past Question",
      semester: "Spring 2026",
      description: "ER modeling, relational algebra, and 3NF/BCNF decomposition practice set.",
      url: "https://www.postgresql.org/docs/current/tutorial.html",
    },
    {
      title: "CSE471 System Analysis & SRS Templates",
      course: "CSE471",
      resourceType: "Slides",
      semester: "Fall 2026",
      description: "Use-case diagrams, functional requirements checklist, and DFD guidelines.",
      url: "https://developer.mozilla.org/en-US/docs/Learn",
    },
  ];

  for (const item of items) {
    await StResource.create({ ...item, addedBy: owner._id });
  }
}

// ===== FEATURE: Study Section demo seed - START =====
// Runs Study Section seeding when SEED_ST=true using existing shared User accounts.
export async function seedStDemoData() {
  const users = await User.find({ role: { $in: ["user", "student", "admin", "campus_admin"] } }).sort({ createdAt: 1 }).limit(3);
  if (users.length === 0) return;

  const owner = users[0];
  const helper = users[1] || users[0];
  await StProfile.findOneAndUpdate(
    { user: helper._id },
    {
      $setOnInsert: {
        user: helper._id,
        department: "CSE",
        reputation: 180,
        badges: ["First accepted"],
        stats: { acceptedAnswers: 3, completedRequests: 3, lostDisputes: 0, ratingTotal: 14, ratingCount: 3 },
      },
    },
    { upsert: true }
  );

  await seedTopics(owner, helper);
  await seedResources(owner);
}
// ===== FEATURE: Study Section demo seed - END =====
