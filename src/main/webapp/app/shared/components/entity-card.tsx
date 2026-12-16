import React from 'react';

export interface IEntityCardProps {
  children: React.ReactNode;
  className?: string;
}

export const EntityCard = ({ children, className }: IEntityCardProps) => (
  <div className={`entity-card${className ? ` ${className}` : ''}`}>{children}</div>
);

export default EntityCard;
