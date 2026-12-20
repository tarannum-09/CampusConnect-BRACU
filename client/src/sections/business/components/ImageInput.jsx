// This component lets an owner add pictures by link or by choosing a file (logo or product images).
import { useState } from "react";
import { ui } from "../constants";
import { readImageFile } from "../utils";

export default function ImageInput({ label, images, max, onChange }) {
  const [link, setLink] = useState("");
  const [problem, setProblem] = useState("");
  const full = images.length >= max;

  // Add an image link typed by the owner.
  function addLink() {
    if (!link.trim() || full) return;
    onChange([...images, link.trim()]);
    setLink("");
  }

  // Read a chosen file and add it as a picture.
  async function addFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file || full) return;
    try {
      onChange([...images, await readImageFile(file)]);
      setProblem("");
    } catch (error) {
      setProblem(error.message);
    }
  }

  return (
    <div>
      <span className={ui.label}>{label} ({images.length}/{max})</span>
      <div className="mt-2 flex flex-wrap gap-2">
        {images.map((image, index) => (
          <div key={index} className="relative">
            <img src={image} alt="" className="h-20 w-20 rounded-lg border border-stone-200 object-cover" />
            <button type="button" className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-red-600 text-xs text-white" onClick={() => onChange(images.filter((_, i) => i !== index))} aria-label="Remove image">×</button>
          </div>
        ))}
      </div>
      {!full && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input className={`${ui.input} mt-0 flex-1`} value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste an image link" />
          <button type="button" className={ui.button} onClick={addLink}>Add link</button>
          <label className={`${ui.button} inline-flex cursor-pointer items-center`}>
            Upload<input type="file" accept="image/*" className="hidden" onChange={addFile} />
          </label>
        </div>
      )}
      {problem && <p className="mt-1 text-sm text-red-700">{problem}</p>}
    </div>
  );
}
