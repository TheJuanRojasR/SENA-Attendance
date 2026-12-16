import React from 'react';
import { Link } from 'react-router';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export type ActionVariant = 'default' | 'delete' | 'power';

export interface IActionIconGroupProps {
  children: React.ReactNode;
  className?: string;
}

export const ActionIconGroup = ({ children, className }: IActionIconGroupProps) => (
  <div className={`action-icons${className ? ` ${className}` : ''}`}>{children}</div>
);

export interface IActionLinkProps {
  to: string;
  icon: IconProp;
  title: string;
  variant?: ActionVariant;
  disabled?: boolean;
  'data-cy'?: string;
}

export const ActionLink = ({ to, icon, title, variant = 'default', disabled = false, 'data-cy': dataCy }: IActionLinkProps) => {
  const variantCls = variant !== 'default' ? variant : '';
  if (disabled) {
    return (
      <span className={`${variantCls} disabled`.trim()} title={title} aria-label={title} aria-disabled="true" data-cy={dataCy}>
        <FontAwesomeIcon icon={icon} />
      </span>
    );
  }
  return (
    <Link to={to} className={variantCls} title={title} aria-label={title} data-cy={dataCy}>
      <FontAwesomeIcon icon={icon} />
    </Link>
  );
};

export interface IActionButtonProps {
  onClick: () => void;
  icon: IconProp;
  title: string;
  variant?: ActionVariant;
  disabled?: boolean;
  'data-cy'?: string;
}

export const ActionButton = ({ onClick, icon, title, variant = 'default', disabled = false, 'data-cy': dataCy }: IActionButtonProps) => (
  <button
    type="button"
    className={variant !== 'default' ? variant : undefined}
    onClick={onClick}
    title={title}
    aria-label={title}
    disabled={disabled}
    data-cy={dataCy}
  >
    <FontAwesomeIcon icon={icon} />
  </button>
);

export default ActionIconGroup;
