import React from 'react';
import { BookOpen } from 'lucide-react';
import Button from './Button';
import './EmptyState.css';

export default function EmptyState({
  icon: Icon = BookOpen,
  title = 'No items found',
  description,
  actionText,
  onAction,
  className = '',
}) {
  return (
    <div className={`empty-state ${className}`}>
      <div className="empty-state-icon">
        <Icon size={32} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-description">{description}</p>}
      {actionText && onAction && (
        <Button variant="primary" size="md" onClick={onAction} className="empty-state-btn">
          {actionText}
        </Button>
      )}
    </div>
  );
}
