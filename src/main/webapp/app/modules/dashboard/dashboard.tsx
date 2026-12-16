import './dashboard.scss';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import { Link } from 'react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faUserPlus } from '@fortawesome/free-solid-svg-icons';

import { useAppSelector } from 'app/config/store';

import { AprenticeDashboard } from './apprentice/dashboard-aprentice';
import { InstructorDashboard } from './instructor/dashboard-instructor';
import { AdminDashboard } from './admin/dashboard-admin';

export interface IDashboardProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isInstructor: boolean;
  isAprentice: boolean;
}

const Dashboard = (props: IDashboardProps) => {
  const account = useAppSelector(state => state.authentication.account);
  // Construir nombre dinámico
  const fullName = account?.firstName ? `${account.firstName} ${account.lastName || ''}`.trim() : account?.login;

  return (
    <div className="dashboard-wrapper">
      {props.isAuthenticated ? (
        <Row className="dashboard-header d-flex justify-content-between align-items-center mb-4">
          <Col md="8" className="header-text">
            <h2 className="dashboard-title">Bienvenido de nuevo, {fullName || 'Usuario'}</h2>

            {props.isAdmin ? (
              <p className="dashboard-subtitle">
                Panel de control general del sistema de asistencia SENA. Visualice el estado global de las fichas, supervise el
                funcionamiento de la plataforma y gestione las alertas administrativas.
              </p>
            ) : null}
            {props.isInstructor ? (
              <p className="dashboard-subtitle">
                Panel de control del instructor. Consulte el estado general de sus formaciones asignadas, gestione el registro de asistencia
                y revise las solicitudes de justificación pendientes.
              </p>
            ) : null}
            {props.isAprentice ? (
              <p className="dashboard-subtitle">
                Panel de control del aprendiz. Consulte la información general de su programa de formación, el estado de sus asistencias
                registradas y el historial de sus justificaciones.
              </p>
            ) : null}
          </Col>

          {/* Botones de acción del Admin movidos al encabezado global */}
          {props.isAdmin ? (
            <Col md="4" className="header-actions d-flex gap-3 justify-content-end mt-3 mt-md-0">
              <Link to="/grade/new" className="btn btn-sena-outline">
                <FontAwesomeIcon icon={faPlus} />
                Crear Ficha
              </Link>
              <Link to="/admin/users/new" className="btn btn-sena-primary">
                <FontAwesomeIcon icon={faUserPlus} />
                Crear Nuevo Usuario
              </Link>
            </Col>
          ) : null}
        </Row>
      ) : null}

      {/* Renderizado dinámico según el rol */}
      <Row>
        <Col md="12">
          {props.isAuthenticated && props.isAdmin ? <AdminDashboard /> : null}
          {props.isAuthenticated && props.isInstructor ? <InstructorDashboard /> : null}
          {props.isAuthenticated && props.isAprentice ? <AprenticeDashboard /> : null}
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
