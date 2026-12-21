// This controller serves curated Study notes/past questions and lets admins manage them.
import { RESOURCE_TYPES } from "../../config/study/constants.js";
import { StResource } from "../../models/study/resource.model.js";

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ===== FEATURE: Study Section curated resources - START =====
// GET /api/study/resources - lists curated notes and past questions with optional filters.
export async function getResources(req, res) {
  const { q, course, type } = req.query;
  const filter = {};
  if (course) filter.course = String(course).trim().toUpperCase();
  if (type && RESOURCE_TYPES.includes(type)) filter.resourceType = type;
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), "i");
    filter.$or = [{ title: rx }, { description: rx }, { course: rx }, { semester: rx }];
  }

  const resources = await StResource.find(filter).sort({ createdAt: -1 }).populate("addedBy", "name role");
  res.json({ total: resources.length, resources });
}

// POST /api/study/resources - lets an admin add a curated resource link.
export async function addResource(req, res) {
  if (!["admin", "campus_admin"].includes(req.user?.role)) {
    return res.status(403).json({ message: "Only admins can add curated resources" });
  }

  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const course = typeof req.body?.course === "string" ? req.body.course.trim().toUpperCase() : "";
  const resourceType = req.body?.resourceType || "Notes";
  const semester = typeof req.body?.semester === "string" ? req.body.semester.trim() : "";
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";

  if (!title || !course || !url) return res.status(400).json({ message: "Title, course and URL are required" });
  if (!RESOURCE_TYPES.includes(resourceType)) return res.status(400).json({ message: `Resource type must be one of: ${RESOURCE_TYPES.join(", ")}` });
  if (!/^https?:\/\/\S+$/i.test(url)) return res.status(400).json({ message: "URL must start with http:// or https://" });

  const resource = await StResource.create({ title, course, resourceType, semester, description, url, addedBy: req.user.id });
  res.status(201).json({ message: "Curated resource added", resource });
}

// DELETE /api/study/resources/:id - lets an admin delete a curated resource.
export async function deleteResource(req, res) {
  if (!["admin", "campus_admin"].includes(req.user?.role)) {
    return res.status(403).json({ message: "Only admins can delete curated resources" });
  }
  const deleted = await StResource.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Resource not found" });
  res.json({ message: "Curated resource removed", resourceId: deleted._id });
}
// ===== FEATURE: Study Section curated resources - END =====
