import React from 'react';

export type StatusBadgeVariant = 'active' | 'inactive' | 'pending' | 'warning' | 'danger' | 'info' | 'locked';

export interface IStatusBadgeProps {
  variant: StatusBadgeVariant;
  label: React.ReactNode;
  className?: string;
}

export const StatusBadge = ({ variant, label, className }: IStatusBadgeProps) => (
  <span className={`badge-status ${variant}${className ? ` ${className}` : ''}`}>
    <span className="dot" aria-hidden="true" />
    {label}
  </span>
);

export default StatusBadge;
