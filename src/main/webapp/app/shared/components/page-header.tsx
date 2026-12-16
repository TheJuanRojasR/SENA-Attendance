import React from 'react';
import { Link } from 'react-router';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export interface IPageHeaderProps {
  section: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  headingId?: string;
  headingDataCy?: string;
  createTo?: string;
  createLabel?: React.ReactNode;
  createIcon?: IconProp;
  createDataCy?: string;
  actions?: React.ReactNode;
}

export const PageHeader = ({
  section,
  title,
  description,
  headingId,
  headingDataCy,
  createTo,
  createLabel,
  createIcon = 'plus',
  createDataCy,
  actions,
}: IPageHeaderProps) => (
  <div className="entity-page-header">
    <div>
      <div className="breadcrumb-text">
        INICIO <span className="separator">/</span> <span className="current">{section}</span>
      </div>
      <h2 id={headingId} data-cy={headingDataCy} className="page-title">
        {title}
      </h2>
      {description ? <p className="page-description">{description}</p> : null}
    </div>
    {actions || (createTo && createLabel) ? (
      <div className="d-flex flex-wrap align-items-center gap-2">
        {actions}
        {createTo && createLabel ? (
          <Link to={createTo} className="btn btn-sena-primary" data-cy={createDataCy}>
            <FontAwesomeIcon icon={createIcon} />
            {createLabel}
          </Link>
        ) : null}
      </div>
    ) : null}
  </div>
);

export default PageHeader;
