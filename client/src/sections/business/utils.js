// Small formatting helpers for the Business Section screens.

// Show a price in taka, for example "৳1,250".
export function money(value) {
  return `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
}

// Show a date and time in a short readable way.
export function dateText(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

// Today's date as YYYY-MM-DD, moved back by the given number of days.
export function dayString(daysAgo = 0) {
  const date = new Date(Date.now() - daysAgo * 86400000);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// Read an image file chosen by the user as a data URL (max about 1 MB).
export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Choose an image file"));
    if (file.size > 1_000_000) return reject(new Error("Image must be smaller than 1 MB"));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image"));
    reader.readAsDataURL(file);
  });
}
