import React from 'react';
import { Card } from 'react-bootstrap';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export type StatKpiTone = 'success' | 'warning' | 'danger' | 'info';

export interface IStatKpiCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: IconProp;
  tone?: StatKpiTone;
}

export const StatKpiCard = ({ title, value, subtitle, icon, tone = 'success' }: IStatKpiCardProps) => (
  <Card className={`stat-kpi-card tone-${tone} h-100`}>
    <div className="d-flex align-items-start justify-content-between gap-3">
      <div>
        <div className="stat-kpi-title">{title}</div>
        <div className="stat-kpi-value tabular-nums">{value}</div>
        {subtitle ? <div className="stat-kpi-subtitle">{subtitle}</div> : null}
      </div>
      {icon && (
        <div className={`stat-kpi-icon tone-${tone}`}>
          <FontAwesomeIcon icon={icon} />
        </div>
      )}
    </div>
  </Card>
);

export default StatKpiCard;
