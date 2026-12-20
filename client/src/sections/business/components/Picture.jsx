// This component shows a photo. If the link is missing or broken it shows a soft plain block instead.
import { useState } from "react";

export default function Picture({ src, alt, className = "", fallbackClass = "aspect-[4/5]" }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return <div role="img" aria-label={alt} className={`bg-gradient-to-br from-[#f3e9df] to-[#e6d5c5] ${fallbackClass} ${className}`} />;
  }
  return <img src={src} alt={alt} loading="lazy" className={`bg-[#f3e9df] ${className}`} onError={() => setBroken(true)} />;
}
