import React from 'react';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export interface IEmptyStateProps {
  message: React.ReactNode;
  description?: React.ReactNode;
  icon?: IconProp;
  action?: React.ReactNode;
}

export const EmptyState = ({ message, description, icon = 'search', action }: IEmptyStateProps) => (
  <div className="empty-state text-center" role="status">
    <div className="empty-state-icon mb-2">
      <FontAwesomeIcon icon={icon} />
    </div>
    <p className="empty-state-title mb-1">{message}</p>
    {description ? <p className="empty-state-description mb-0">{description}</p> : null}
    {action ? <div className="mt-3">{action}</div> : null}
  </div>
);

export default EmptyState;
