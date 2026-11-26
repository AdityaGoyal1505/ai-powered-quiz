import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import Button from './Button';
import './ErrorMessage.css';

export default function ErrorMessage({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}) {
  return (
    <div className={`error-banner ${className}`} role="alert">
      <div className="error-banner-icon">
        <AlertCircle size={20} />
      </div>
      <div className="error-banner-content">
        {title && <h4 className="error-banner-title">{title}</h4>}
        {message && <p className="error-banner-message">{message}</p>}
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          icon={RotateCcw}
          className="error-banner-retry"
        >
          Try Again
        </Button>
      )}
    </div>
  );
}
