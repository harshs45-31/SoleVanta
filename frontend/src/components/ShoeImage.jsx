import { useState } from 'react';
import { imageUrl } from '../services/api';

// Shows the product image; if it is missing or broken, shows a neat placeholder instead
export default function ShoeImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`img-fallback ${className}`} role="img" aria-label={alt}>
        <svg viewBox="0 0 120 70" width="46%" aria-hidden="true">
          <path d="M8 50 C8 38 14 30 22 28 L38 25 C44 14 52 10 58 10 C65 11 67 22 75 27 C88 29 108 33 110 44 L110 52 L8 52 Z" fill="currentColor" opacity=".35" />
        </svg>
      </div>
    );
  }
  return <img className={className} src={imageUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
