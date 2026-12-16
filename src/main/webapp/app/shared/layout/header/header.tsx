import './header.scss';

import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal, Nav, Navbar } from 'react-bootstrap';
import { Storage } from 'react-jhipster';
import { Link } from 'react-router';

import LoadingBar, { LoadingBarRef } from 'react-top-loading-bar';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import LinkButton from 'app/shared/components/link-button';
import { setLocale } from 'app/shared/reducers/locale';
import { AccountMenuItemsAuthenticated, AdminMenu, EntitiesMenu, LocaleMenu } from '../menus';
import MenuItem from '../menus/menu-item';
import { Brand } from './header-components';

export interface IHeaderProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  ribbonEnv: string;
  isInProduction: boolean;
  isOpenAPIEnabled: boolean;
  currentLocale: string;
}

const getHelpTips = (authorities: readonly string[]) => {
  if (authorities.includes('ROLE_ADMIN')) {
    return [
      'Las fichas en estado CANCELADA pasan a solo lectura y no permiten editar ni registrar asistencia.',
      'Al vincular un aprendiz a una ficha, seleccione Tipo y Número de documento.',
      'En Administración y Catálogos y Sistema puede gestionar programas, trimestres, jornadas y auditoría.',
    ];
  }
  if (authorities.includes('ROLE_INSTRUCTOR')) {
    return [
      'Al iniciar la toma de asistencia, todos los aprendices quedan marcados por defecto como Asistió.',
      'Las jornadas nocturnas y de madrugada admiten horarios con cruce de medianoche.',
      'Desde Seguimiento puede revisar justificaciones pendientes (incluyendo plazos vencidos) y atender alertas.',
    ];
  }
  return [
    'El cupo de justificaciones se calcula por trimestre académico vigente.',
    'Si una justificación solicita subsanación, adjunte soporte en PDF o imagen (máx. 5 MB) y comentario obligatorio.',
    'Haga clic en la campana superior para consultar sus notificaciones recientes.',
  ];
};

const Header = (props: IHeaderProps) => {
  const dispatch = useAppDispatch();
  const [navExpanded, setNavExpanded] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const handleLocaleChange = langKey => {
    Storage.session.set('locale', langKey);
    dispatch(setLocale(langKey));
  };

  const loadingBarRef = useRef<LoadingBarRef>(null);
  const loadingCount = useAppSelector(state => state.loadingBar.count);
  const account = useAppSelector(state => state.authentication.account);
  const unreadCount = useAppSelector(state => state.notification?.unreadCount ?? 0);
  // El nombre real vive en el UserProfile (state.settings.profile), no en el User/account: el
  // AdminUserDTO que devuelve /api/account no tiene firstName/lastName, solo login/email/etc.
  const profile = useAppSelector(state => state.settings.profile);
  const fullName = profile?.firstName ? `${profile.firstName} ${profile.firstLastName || ''}`.trim() : account?.login;
  const helpTips = getHelpTips(account?.authorities ?? []);

  useEffect(() => {
    if (loadingCount > 0) {
      loadingBarRef.current?.continuousStart();
    } else {
      loadingBarRef.current?.complete();
    }
  }, [loadingCount]);

  /* jhipster-needle-add-element-to-menu - JHipster will add new menu items here */

  return (
    <div id="app-header">
      <LoadingBar ref={loadingBarRef} className="loading-bar" color="#39a900" />
      <Navbar
        expanded={navExpanded}
        onToggle={expanded => setNavExpanded(expanded)}
        data-cy="navbar"
        data-bs-theme={props.isAuthenticated ? 'dark' : 'light'}
        expand="md"
        className={`navbar pad ${props.isAuthenticated ? 'navbar-authenticated' : 'navbar-public'}`}
        collapseOnSelect
      >
        <Navbar.Toggle aria-controls="header-tabs" aria-label="Menú de navegación" />
        {/* CONTROL DE LOGO RESPONSIVO */}
        {props.isAuthenticated ? (
          /* Si está autenticado: Solo se muestra en móviles (se oculta de 'md' en adelante) */
          <div className="d-block d-md-none">
            <Brand isAuthenticated={props.isAuthenticated} />
          </div>
        ) : (
          /* Si NO está autenticado (Landing): Se muestra siempre en cualquier pantalla */
          <Brand isAuthenticated={props.isAuthenticated} />
        )}
        <Navbar.Collapse id="header-tabs">
          <Nav className="ms-auto d-flex flex-row flex-wrap align-items-center justify-content-center header-right-panel gap-3 mt-3 mt-md-0">
            {/* VISTA PARA NO LOGUEADOS */}
            {!props.isAuthenticated && (
              <>
                <LinkButton to="/login" variant="primary" translationKey="global.menu.account.login" data-cy="login">
                  Sign in
                </LinkButton>
                <LinkButton to="/account/register" translationKey="global.menu.account.register" data-cy="register">
                  Register
                </LinkButton>
              </>
            )}

            {/* VISTA PARA LOGUEADOS */}
            {props.isAuthenticated && (
              <>
                {/* Campana conectada a /notification */}
                <Link
                  to="/notification"
                  className="header-icon-btn"
                  aria-label="Notificaciones"
                  title="Notificaciones"
                  data-cy="headerNotifications"
                >
                  <FontAwesomeIcon icon="bell" />
                  {unreadCount > 0 && (
                    <span className="notification-badge" aria-label={`${unreadCount} sin leer`}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Ayuda contextual */}
                <button
                  type="button"
                  className="header-icon-btn"
                  onClick={() => setShowHelpModal(true)}
                  aria-label="Ayuda del sistema"
                  title="Ayuda"
                  data-cy="headerHelp"
                >
                  <FontAwesomeIcon icon="question-circle" />
                </button>

                {/* Dropdown del Admin (Solo visible para Admin, mostrando solo icono) */}
                {props.isAdmin && (
                  <div className="admin-icon-menu">
                    <AdminMenu showOpenAPI={props.isOpenAPIEnabled} showName={false} />
                  </div>
                )}

                {/* Separador */}
                <div className="header-separator"></div>

                {/* Perfil de Usuario */}
                <Link
                  to="/account/settings"
                  className="user-profile-info d-flex align-items-center"
                  aria-label="Configuración de cuenta"
                  data-cy="headerProfile"
                >
                  <span className="user-name me-3">{fullName}</span>
                  <div className="user-avatar-icon">
                    <FontAwesomeIcon icon="user" />
                  </div>
                </Link>
              </>
            )}

            <LocaleMenu currentLocale={props.currentLocale} onClick={handleLocaleChange} />
          </Nav>
          {props.isAuthenticated && (
            <Nav className="d-md-none flex-column w-100 mobile-nav-links mt-4 pt-3 border-top" onClick={() => setNavExpanded(false)}>
              <MenuItem icon="tachometer-alt" to="/dashboard">
                Dashboard
              </MenuItem>
              <EntitiesMenu />
              {props.isAdmin && (
                <div className="mt-2 pt-2 border-top mobile-admin-menu" onClick={e => e.stopPropagation()}>
                  <AdminMenu showOpenAPI={props.isOpenAPIEnabled} variant="accordion" showName />
                </div>
              )}
              <div className="mt-3 pt-2 border-top">
                <AccountMenuItemsAuthenticated />
              </div>
            </Nav>
          )}
        </Navbar.Collapse>
      </Navbar>

      <Modal show={showHelpModal} onHide={() => setShowHelpModal(false)} centered data-cy="helpModal">
        <Modal.Header closeButton>
          <Modal.Title className="fs-5 fw-bold">Guía rápida de SENA Attendance</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <ul className="mb-0 ps-3 d-flex flex-column gap-2">
            {helpTips.map(tip => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="primary" className="btn-sena-primary" onClick={() => setShowHelpModal(false)}>
            Entendido
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Header;
