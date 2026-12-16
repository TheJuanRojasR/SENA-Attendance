import React, { useEffect } from 'react';
import { Alert, Card, Col, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getDashboard } from 'app/modules/dashboard/dashboard.reducer';
import { EmptyState, EntityCard, StatKpiCard, StatusBadge } from 'app/shared/components';

// UC023, panel de Aprendiz: attendance/failuresByGrade/upcomingClasses dependen del trimestre
// activo y viajan vacíos con trimesterMessage cuando no hay uno (E2); justifications, grades y
// activeAlerts se calculan siempre.
export const AprenticeDashboard = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(getDashboard());
  }, []);

  const dashboard = useAppSelector(state => state.dashboard.dashboard);
  const failuresByGrade = dashboard.failuresByGrade ?? [];
  const upcomingClasses = dashboard.upcomingClasses ?? [];
  const grades = dashboard.grades ?? [];
  const justifications = dashboard.justifications;
  const withinCorrectionWindow = justifications?.withinCorrectionWindow ?? [];

  return (
    <div className="d-flex flex-column gap-4">
      <Row className="g-3">
        <Col md="4">
          <StatKpiCard
            title="Asistencia del trimestre"
            value={dashboard.attendance ? `${dashboard.attendance.percentage}%` : '—'}
            icon="check"
            tone="success"
            subtitle={
              dashboard.attendance
                ? `A: ${dashboard.attendance.present} · F: ${dashboard.attendance.failure} · J: ${dashboard.attendance.justified}`
                : undefined
            }
          />
        </Col>
        <Col md="4">
          <StatKpiCard
            title="Justificaciones pendientes"
            value={justifications?.pending ?? 0}
            icon="file"
            tone="warning"
            subtitle={<Link to="/justification">Ver mis justificaciones</Link>}
          />
        </Col>
        <Col md="4">
          <StatKpiCard title="Alertas activas" value={dashboard.activeAlerts ?? 0} icon="triangle-exclamation" tone="danger" />
        </Col>
      </Row>

      {dashboard.trimesterMessage ? (
        <Alert variant="info" className="mb-0">
          {dashboard.trimesterMessage}
        </Alert>
      ) : null}

      {failuresByGrade.length > 0 ? (
        <EntityCard>
          <h3 className="h5 fw-bold mb-3">Fallas no justificadas por ficha</h3>
          <div className="table-responsive">
            <Table className="custom-table" hover responsive size="sm">
              <thead>
                <tr>
                  <th>FICHA</th>
                  <th>FALLAS</th>
                  <th>UMBRAL</th>
                  <th>TE FALTAN</th>
                </tr>
              </thead>
              <tbody>
                {failuresByGrade.map(item => (
                  <tr key={item.gradeId}>
                    <td>
                      <span className="badge-initials tabular-nums">{item.gradeCode}</span>
                    </td>
                    <td className="tabular-nums fw-bold">{item.unexcusedFailures}</td>
                    <td className="tabular-nums">{item.threshold}</td>
                    <td className="tabular-nums">{item.missingToThreshold}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </EntityCard>
      ) : null}

      {withinCorrectionWindow.length > 0 ? (
        <EntityCard>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h3 className="h5 fw-bold mb-0">Justificaciones por subsanar</h3>
            <Link to="/justification" className="fw-bold">
              Ir a mis justificaciones
            </Link>
          </div>
          <p className="text-muted mb-3">Estas partes fueron rechazadas y todavía puedes corregirlas desde tus justificaciones.</p>
          <div className="table-responsive">
            <Table className="custom-table" hover responsive size="sm">
              <thead>
                <tr>
                  <th>MATERIA</th>
                  <th>PLAZO</th>
                  <th>DÍAS HÁBILES RESTANTES</th>
                </tr>
              </thead>
              <tbody>
                {withinCorrectionWindow.map((item, index) => (
                  <tr key={`${item.id}-${index}`}>
                    <td className="fw-bold">{item.subjectName}</td>
                    <td className="tabular-nums">{item.deadline}</td>
                    <td>
                      <StatusBadge
                        variant={item.remainingBusinessDays === 0 ? 'danger' : 'warning'}
                        label={`${item.remainingBusinessDays ?? 0} días`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </EntityCard>
      ) : null}

      <EntityCard>
        <h3 className="h5 fw-bold mb-3">Mis fichas y materias</h3>
        {grades.length === 0 ? (
          <EmptyState icon="graduation-cap" message="No estás matriculado en ninguna ficha." />
        ) : (
          <Row className="g-3">
            {grades.map(grade => (
              <Col md="6" key={grade.gradeId}>
                <Card className="h-100 top-border-card">
                  <Card.Body>
                    <Card.Title className="fw-bold">Ficha {grade.gradeCode}</Card.Title>
                    <Card.Subtitle className="text-muted mb-2">{grade.programName}</Card.Subtitle>
                    <p className="mb-0">{(grade.subjects ?? []).map(subject => subject.subjectName).join(', ')}</p>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </EntityCard>

      {!dashboard.trimesterMessage ? (
        <EntityCard>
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
      ) : null}
    </div>
  );
};

export default AprenticeDashboard;
