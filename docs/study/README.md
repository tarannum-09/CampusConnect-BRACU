# Study Section (`st`, `study`) — Project Overview

**Owner:** Talha Ali (`Talha-362`, ID `23301504`)  
**Scope:** Modules 1 & 2 implemented under `backend/sections/study/` and `client/src/sections/study/` using the shared CampusConnect login (`requireLogin`, `User`) and shared MongoDB database (`test` via `MONGO_URI`).

## Architecture (Screen → API → Route → Controller → Model → Collection)

1. **Browse, Search, Filter & My Topics**
   - `Browse.jsx` (`BrowseFilters.jsx`, `TopicCard.jsx`) → `studyApi.topics` / `studyApi.myTopics` / `studyApi.bookmarks` → `topic.routes.js` → `topic.controller.js` / `topic-library.controller.js` → `StTopic` (`st_topics`) & `StProfile` (`st_profiles`).
2. **Post / Edit / Delete Topics & Similar Resolved Suggestions**
   - `PostTopic.jsx` (`SimilarSuggestions.jsx`, `TopicPreviewCard.jsx`) → `studyApi.createTopic` / `updateTopic` / `deleteTopic` / `similar` → `topic.routes.js` → `topic.controller.js` / `topic-library.controller.js` → `StTopic` (`st_topics`).
3. **Curated Resources (Notes & Past Questions)**
   - `Resources.jsx` → `studyApi.resources` / `addResource` / `deleteResource` → `resource.routes.js` → `resource.controller.js` → `StResource` (`st_resources`).
4. **Helper Applications & Single-Helper Selection**
   - `ApplyModal.jsx` / `TopicApplicants.jsx` / `Applicants.jsx` → `studyApi.apply` / `applicants` / `selectApplicant` → `topic.routes.js` → `application.controller.js` → `StApplication` (`st_applications`) & `StTopic` (`st_topics`).
   - Paid topics check `minTrust` and allow only the 1 accepted helper to answer. Unpaid topics allow anyone (except the poster) to answer until 1 applicant is accepted.
5. **Answers, Upvotes, Best Answer, Trust Score & Mutual Ratings**
   - `TopicDetail.jsx` (`AnswerForm.jsx`, `AnswerItem.jsx`, `RatingPanel.jsx`, `HelperCard.jsx`) → `answer.routes.js` / `topic.routes.js` / `user.routes.js` → `answer.controller.js` / `answer-actions.controller.js` / `rating.controller.js` / `user.controller.js` → `StAnswer` (`st_answers`), `StRating` (`st_ratings`), `StProfile` (`st_profiles`).
