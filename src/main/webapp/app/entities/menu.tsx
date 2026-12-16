import React, { useState } from 'react';
import { Translate } from 'react-jhipster';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppSelector } from 'app/config/store';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { Authority } from 'app/shared/jhipster/constants';
import MenuItem from 'app/shared/layout/menus/menu-item';

interface INavGroupProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const NavGroup = ({ title, children, defaultOpen = true }: INavGroupProps) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="nav-group">
      <button
        type="button"
        className="nav-group-toggle"
        aria-expanded={open}
        onClick={e => {
          e.stopPropagation();
          setOpen(prev => !prev);
        }}
      >
        <span>{title}</span>
        <FontAwesomeIcon icon="chevron-down" className={`nav-group-chevron ${open ? 'open' : ''}`} />
      </button>
      {open && <div className="nav-group-items">{children}</div>}
    </div>
  );
};

const EntitiesMenu = () => {
  const authorities = useAppSelector(state => state.authentication.account.authorities);

  const isAdmin = hasAnyAuthority(authorities, [Authority.ADMIN]);
  const isInstructor = hasAnyAuthority(authorities, ['ROLE_INSTRUCTOR']);
  const isApprentice = hasAnyAuthority(authorities, ['ROLE_APPRENTICE']);

  const adminOrInstructor = isAdmin || isInstructor;
  const adminOrApprentice = isAdmin || isApprentice;

  return (
    <>
      {(isAdmin || isInstructor || isApprentice) && (
        <NavGroup title="Operación Académica">
          {isInstructor && (
            <MenuItem icon="th-large" to="/class-section/mine">
              Mis fichas
            </MenuItem>
          )}
          {isInstructor && (
            <MenuItem icon="clipboard-list" to="/attendance/session">
              Tomar asistencia
            </MenuItem>
          )}
          {isAdmin && (
            <MenuItem icon="th-list" to="/grade">
              <Translate contentKey="global.menu.entities.grade" />
            </MenuItem>
          )}
          {isAdmin && (
            <MenuItem icon="book-open" to="/class-section">
              <Translate contentKey="global.menu.entities.classSection" />
            </MenuItem>
          )}
          {adminOrInstructor && (
            <MenuItem icon="user-graduate" to="/apprentice">
              <Translate contentKey="global.menu.entities.apprentice" />
            </MenuItem>
          )}
          {adminOrInstructor && (
            <MenuItem icon="clock" to="/class-schedule">
              <Translate contentKey="global.menu.entities.classSchedule" />
            </MenuItem>
          )}
          {adminOrInstructor && (
            <MenuItem icon="ban" to="/class-exception">
              <Translate contentKey="global.menu.entities.classException" />
            </MenuItem>
          )}
          {(adminOrInstructor || isApprentice) && (
            <MenuItem icon="tasks" to="/attendance">
              <Translate contentKey="global.menu.entities.attendance" />
            </MenuItem>
          )}
        </NavGroup>
      )}

      <NavGroup title="Seguimiento">
        <MenuItem icon="bell" to="/notification">
          <Translate contentKey="global.menu.entities.notification" />
        </MenuItem>
        {adminOrApprentice && (
          <MenuItem icon="file" to="/justification">
            <Translate contentKey="global.menu.entities.justification" />
          </MenuItem>
        )}
        {adminOrInstructor && (
          <MenuItem icon="clipboard-check" to="/justification-details">
            <Translate contentKey="global.menu.entities.justificationDetails" />
          </MenuItem>
        )}
        {adminOrInstructor && (
          <MenuItem icon="triangle-exclamation" to="/alert">
            <Translate contentKey="global.menu.entities.alert" />
          </MenuItem>
        )}
      </NavGroup>

      {isAdmin && (
        <NavGroup title="Catálogos y Sistema">
          <MenuItem icon="graduation-cap" to="/program">
            <Translate contentKey="global.menu.entities.program" />
          </MenuItem>
          <MenuItem icon="calendar-alt" to="/trimester">
            <Translate contentKey="global.menu.entities.trimester" />
          </MenuItem>
          <MenuItem icon="layer-group" to="/modality">
            <Translate contentKey="global.menu.entities.modality" />
          </MenuItem>
          <MenuItem icon="cloud-sun" to="/time-slot">
            <Translate contentKey="global.menu.entities.timeSlot" />
          </MenuItem>
          <MenuItem icon="id-card" to="/document-type">
            <Translate contentKey="global.menu.entities.documentType" />
          </MenuItem>
          <MenuItem icon="tag" to="/justification-type">
            <Translate contentKey="global.menu.entities.justificationType" />
          </MenuItem>
          <MenuItem icon="cogs" to="/global-configuration">
            <Translate contentKey="global.menu.entities.globalConfiguration" />
          </MenuItem>
          <MenuItem icon="eye" to="/audit-log">
            <Translate contentKey="global.menu.entities.auditLog" />
          </MenuItem>
        </NavGroup>
      )}
      {/* jhipster-needle-add-entity-to-menu - JHipster will add entities to the menu here */}
    </>
  );
};

export default EntitiesMenu;
