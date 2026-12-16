import React, { useEffect } from 'react';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getDashboard } from 'app/modules/dashboard/dashboard.reducer';
import { EmptyState, EntityCard, StatKpiCard } from 'app/shared/components';

// UC023, panel de Instructor: pendingJustifications, activeAlerts, assignedSubjects/Grades/
// Apprentices se calculan siempre (independientes de trimestre); todayClasses/upcomingClasses
// dependen del trimestre activo y viajan vacíos con trimesterMessage cuando no hay uno (E2).
export const InstructorDashboard = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(getDashboard());
  }, []);

  const dashboard = useAppSelector(state => state.dashboard.dashboard);
  const todayClasses = dashboard.todayClasses ?? [];
  const upcomingClasses = dashboard.upcomingClasses ?? [];

  return (
    <div className="d-flex flex-column gap-4">
      <Row className="g-3">
        <Col md="6" lg="4" xl="2" className="flex-grow-1">
          <StatKpiCard
            title="Justificaciones pendientes"
            value={dashboard.pendingJustifications ?? 0}
            icon="clipboard-check"
            tone="warning"
            subtitle={<Link to="/justification-details">Ir a la bandeja</Link>}
          />
        </Col>
        <Col md="6" lg="4" xl="2" className="flex-grow-1">
          <StatKpiCard
            title="Alertas activas"
            value={dashboard.activeAlerts ?? 0}
            icon="triangle-exclamation"
            tone="danger"
            subtitle={<Link to="/alert">Ver alertas</Link>}
          />
        </Col>
        <Col md="6" lg="4" xl="2" className="flex-grow-1">
          <StatKpiCard title="Materias asignadas" value={dashboard.assignedSubjects ?? 0} icon="book-open" tone="info" />
        </Col>
        <Col md="6" lg="6" xl="3" className="flex-grow-1">
          <StatKpiCard
            title="Fichas a mi cargo"
            value={dashboard.assignedGrades ?? 0}
            icon="th-large"
            tone="success"
            subtitle={<Link to="/class-section/mine">Ver mis fichas</Link>}
          />
        </Col>
        <Col md="6" lg="6" xl="3" className="flex-grow-1">
          <StatKpiCard title="Aprendices a mi cargo" value={dashboard.assignedApprentices ?? 0} icon="user-graduate" tone="success" />
        </Col>
      </Row>

      {dashboard.trimesterMessage ? (
        <Alert variant="info" className="mb-0">
          {dashboard.trimesterMessage}
        </Alert>
      ) : (
        <Row className="g-4">
          <Col lg="6">
            <EntityCard className="h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h5 fw-bold mb-0">Clases de hoy</h3>
                <Link to="/attendance/session" className="btn btn-sena-primary btn-sm">
                  Tomar asistencia
                </Link>
              </div>
              {todayClasses.length === 0 ? (
                <EmptyState icon="clock" message="No tienes clases programadas hoy." />
              ) : (
                <div className="table-responsive">
                  <Table className="custom-table" hover responsive size="sm">
                    <thead>
                      <tr>
                        <th>MATERIA</th>
                        <th>FICHA</th>
                        <th>HORARIO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todayClasses.map((session, index) => (
                        <tr key={`${session.classSectionId}-${index}`}>
                          <td className="fw-bold">{session.subjectName}</td>
                          <td>
                            <span className="badge-initials tabular-nums">{session.gradeCode}</span>
                          </td>
                          <td className="tabular-nums">
                            {session.startTime} - {session.endTime}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </EntityCard>
          </Col>

          <Col lg="6">
            <EntityCard className="h-100">
              <h3 className="h5 fw-bold mb-3">Próximas clases</h3>
              {upcomingClasses.length === 0 ? (
                <EmptyState icon="calendar-alt" message="No tienes próximas clases programadas." />
              ) : (
                <div className="table-responsive">
                  <Table className="custom-table" hover responsive size="sm">
                    <thead>
                      <tr>
                        <th>FECHA</th>
                        <th>MATERIA</th>
                        <th>FICHA</th>
                        <th>HORARIO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingClasses.map((session, index) => (
                        <tr key={`${session.classSectionId}-${index}`}>
                          <td className="tabular-nums">{session.date}</td>
                          <td className="fw-bold">{session.subjectName}</td>
                          <td>
                            <span className="badge-initials tabular-nums">{session.gradeCode}</span>
                          </td>
                          <td className="tabular-nums">
                            {session.startTime} - {session.endTime}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </EntityCard>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default InstructorDashboard;
