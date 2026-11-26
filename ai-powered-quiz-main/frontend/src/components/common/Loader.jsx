import React from 'react';
import { Loader2 } from 'lucide-react';
import './Loader.css';

export default function Loader({
  text = 'Loading...',
  fullScreen = false,
  size = 32,
  inline = false,
}) {
  if (inline) {
    return (
      <div className="loader-inline">
        <Loader2 size={16} className="animate-spin text-accent" />
        {text && <span className="loader-inline-text">{text}</span>}
      </div>
    );
  }

  const content = (
    <div className="loader-wrapper">
      <Loader2 size={size} className="animate-spin text-accent" />
      {text && <p className="loader-text">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return <div className="loader-fullscreen">{content}</div>;
  }

  return <div className="loader-container">{content}</div>;
}
