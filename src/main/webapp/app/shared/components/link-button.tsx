import React from 'react';
import { Button, ButtonProps } from 'react-bootstrap';
import { Translate } from 'react-jhipster';
import { Link } from 'react-router';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export interface ILinkButtonProps extends Omit<ButtonProps, 'as' | 'href'> {
  to: string;
  translationKey?: string;
  icon?: IconProp;
  children?: string | React.ReactElement | (string | React.ReactElement)[];
  'data-cy'?: string;
}

const LinkButton = ({ to, translationKey, icon, children, ...buttonProps }: ILinkButtonProps) => (
  <Button as={Link as any} to={to} {...buttonProps}>
    {icon ? <FontAwesomeIcon icon={icon} className="me-2" /> : null}
    {translationKey ? <Translate contentKey={translationKey}>{children}</Translate> : children}
  </Button>
);

export default LinkButton;
