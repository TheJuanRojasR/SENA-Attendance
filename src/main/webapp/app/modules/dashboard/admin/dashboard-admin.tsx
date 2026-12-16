import React, { useEffect } from 'react';
import { Card, Table } from 'react-bootstrap';
import { Link } from 'react-router';

import { faGraduationCap, faShapes, faUserGroup, faUsers } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getDashboard as getAdminKpis } from 'app/modules/dashboard/dashboard.reducer';
import { ActionIconGroup, ActionLink, EmptyState, StatusBadge, StatusBadgeVariant } from 'app/shared/components';

import './dashboard-admin.scss';

const getRecentGradeVariant = (state?: string): StatusBadgeVariant => {
  switch (state) {
    case 'ACTIVA':
      return 'active';
    case 'PENDIENTE':
      return 'pending';
    case 'APLAZADA':
      return 'warning';
    case 'CANCELADA':
      return 'locked';
    default:
      return 'inactive';
  }
};

export const AdminDashboard = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(getAdminKpis());
  }, []);

  const adminKpis = useAppSelector(state => state.dashboard.dashboard.kpis);
  const recentGrades = useAppSelector(state => state.dashboard.dashboard.recentGrades) ?? [];

  return (
    <div className="admin-dashboard-container pt-0">
      {/* 1. SECCIÓN DE TARJETAS KPI */}
      <div className="kpi-cards-container d-flex flex-column flex-lg-row justify-content-between mb-4 gap-3">
        <Card className="kpi-card flex-fill">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div className="icon-wrapper green-bg">
              <FontAwesomeIcon icon={faUserGroup} className="kpi-icon" />
            </div>
          </div>
          <p className="kpi-title text-uppercase mb-1">Total Usuarios</p>
          <h3 className="kpi-value fw-bold mb-0">{adminKpis?.totalUsers || '0'}</h3>
        </Card>

        <Card className="kpi-card flex-fill">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div className="icon-wrapper green-bg">
              <FontAwesomeIcon icon={faUsers} className="kpi-icon" />
            </div>
          </div>
          <p className="kpi-title text-uppercase mb-1">Fichas Activas</p>
          <h3 className="kpi-value fw-bold mb-0">{adminKpis?.activeGrades || '0'}</h3>
        </Card>

        <Card className="kpi-card flex-fill">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div className="icon-wrapper green-bg">
              <FontAwesomeIcon icon={faGraduationCap} className="kpi-icon" />
            </div>
          </div>
          <p className="kpi-title text-uppercase mb-1">Programas de Formación</p>
          <h3 className="kpi-value fw-bold mb-0">{adminKpis?.totalPrograms || '0'}</h3>
        </Card>

        <Card className="kpi-card flex-fill">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div className="icon-wrapper green-bg">
              <FontAwesomeIcon icon={faShapes} className="kpi-icon" />
            </div>
          </div>
          <p className="kpi-title text-uppercase mb-1">Modalidades de Estudio</p>
          <h3 className="kpi-value fw-bold mb-0">{adminKpis?.totalModalities || '0'}</h3>
        </Card>
      </div>

      {/* 2. SECCIÓN DE TABLA (Fichas Recientes — UC023 usa jornada) */}
      <Card className="recent-grades-card">
        <div className="d-flex justify-content-between align-items-center p-4 border-bottom bg-light rounded-top">
          <h5 className="mb-0 fw-bold text-dark">Fichas Creadas Recientemente</h5>
          <Link to="/grade" className="fw-bold">
            Ver Todo
          </Link>
        </div>
        <div className="table-responsive p-0 m-0">
          {recentGrades.length > 0 ? (
            <Table className="custom-dashboard-table mb-0" hover>
              <thead className="bg-light text-uppercase">
                <tr>
                  <th className="ps-4">ID Ficha</th>
                  <th>Nombre del Programa</th>
                  <th>Jornada</th>
                  <th>Estado</th>
                  <th className="text-end pe-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {recentGrades.map((grade, i) => {
                  const isCancelled = grade.state === 'CANCELADA';
                  return (
                    <tr key={`grade-${grade.id || i}`}>
                      <td className="ps-4 fw-bold tabular-nums">
                        <span className="badge-initials">{grade.code}</span>
                      </td>
                      <td className="text-dark fw-bold">{grade.programName}</td>
                      <td className="text-dark">{grade.jornada || grade.instructorName || 'Sin asignar'}</td>
                      <td>
                        <StatusBadge variant={getRecentGradeVariant(grade.state)} label={grade.state || 'ACTIVA'} />
                      </td>
                      <td className="text-end pe-4">
                        <ActionIconGroup>
                          <ActionLink to={`/grade/${grade.id}`} icon="eye" title="Ver Ficha" />
                          <ActionLink
                            to={`/grade/${grade.id}/edit`}
                            icon="pencil-alt"
                            title={isCancelled ? 'Ficha cancelada: solo lectura' : 'Editar Ficha'}
                            disabled={isCancelled}
                          />
                        </ActionIconGroup>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          ) : (
            <div className="p-4">
              <EmptyState message="No hay fichas creadas recientemente." />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
