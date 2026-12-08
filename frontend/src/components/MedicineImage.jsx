import { useState } from "react";
const capsule = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect x="14" y="4" width="20" height="40" rx="10" fill="none" stroke="#637168" stroke-width="3" transform="rotate(35 24 24)"/><path d="M16 18l16 12" stroke="#637168" stroke-width="3"/></svg>');

export default function MedicineImage({ image, name, small = false }) {
  const [failedImage, setFailedImage] = useState(null);
  const hasImage = image && failedImage !== image;
  return (
    <div className={`medicine-photo ${small ? "medicine-photo-small" : ""}`}>
      <img
        src={hasImage ? image : capsule}
        alt={
          hasImage ? name : `No photo available for ${name || "this medicine"}`
        }
        loading="lazy"
        onError={() => setFailedImage(image)}
        className={hasImage ? "" : "medicine-photo-placeholder"}
      />
      {!hasImage && !small && <span>Photo not added yet</span>}
    </div>
  );
}
