import React, { useEffect, useState } from 'react';
import { Col, Row, Table } from 'react-bootstrap';
import { getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getMine } from 'app/entities/class-section/class-section.reducer';
import {
  ActionIconGroup,
  ActionLink,
  EmptyState,
  EntityCard,
  EntityPagination,
  PageHeader,
  StatusBadge,
  StatusBadgeVariant,
} from 'app/shared/components';
import { StateAttendance } from 'app/shared/model/enumerations/state-attendance.model';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './attendance.reducer';

const getAttendanceBadgeVariant = (state?: string): StatusBadgeVariant => {
  switch (state) {
    case 'FALLA':
      return 'danger';
    case 'JUSTIFICADA':
      return 'info';
    default:
      return 'active';
  }
};

// A1: historial de asistencia. El backend ya acota por rol (instructor -> sus materias,
// aprendiz -> las suyas), así que este mismo listado sirve para ambos.
export const Attendance = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'date'), pageLocation.search),
  );
  const [classSectionId, setClassSectionId] = useState('');
  const [date, setDate] = useState('');
  const [stateAttendance, setStateAttendance] = useState('');

  const attendanceList = useAppSelector(state => state.attendance.entities);
  const myClassSections = useAppSelector(state => state.classSection.mine);
  const loading = useAppSelector(state => state.attendance.loading);
  const totalItems = useAppSelector(state => state.attendance.totalItems);
  const isInstructor = myClassSections.length > 0;

  useEffect(() => {
    dispatch(getMine());
  }, []);

  const getAllEntities = () => {
    dispatch(
      getEntities({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
        classSectionId: classSectionId || undefined,
        date: date || undefined,
        stateAttendance: stateAttendance || undefined,
      }),
    );
  };

  useEffect(() => {
    getAllEntities();
    const endURL = `?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`;
    if (pageLocation.search !== endURL) {
      navigate(`${pageLocation.pathname}${endURL}`);
    }
  }, [paginationState.activePage, paginationState.order, paginationState.sort, classSectionId, date, stateAttendance]);

  useEffect(() => {
    const params = new URLSearchParams(pageLocation.search);
    const page = params.get('page');
    const sort = params.get(SORT);
    if (page && sort) {
      const sortSplit = sort.split(',');
      setPaginationState({
        ...paginationState,
        activePage: +page,
        sort: sortSplit[0],
        order: sortSplit[1],
      });
    }
  }, [pageLocation.search]);

  const handlePagination = currentPage => setPaginationState({ ...paginationState, activePage: currentPage });

  const resetToFirstPage = () => setPaginationState({ ...paginationState, activePage: 1 });

  return (
    <div>
      <PageHeader
        section="ASISTENCIA"
        title="Historial de asistencia"
        description="Consulte los registros de asistencia por materia, fecha y estado."
        headingId="attendance-heading"
        headingDataCy="AttendanceHeading"
        createTo={isInstructor ? '/attendance/session' : undefined}
        createLabel={isInstructor ? 'Tomar asistencia' : undefined}
        createIcon="clipboard-list"
      />

      <EntityCard>
        <Row className="g-3 mb-3">
          {isInstructor ? (
            <Col md="4">
              <select
                className="form-select"
                aria-label="Filtrar por materia"
                value={classSectionId}
                onChange={e => {
                  setClassSectionId(e.target.value);
                  resetToFirstPage();
                }}
              >
                <option value="">Todas mis materias</option>
                {myClassSections.map(cs => (
                  <option value={cs.id} key={cs.id}>
                    {cs.subjectName} — Ficha {cs.grade?.code}
                  </option>
                ))}
              </select>
            </Col>
          ) : null}
          <Col md="3">
            <input
              type="date"
              className="form-control"
              aria-label="Filtrar por fecha"
              value={date}
              onChange={e => {
                setDate(e.target.value);
                resetToFirstPage();
              }}
            />
          </Col>
          <Col md="3">
            <select
              className="form-select"
              aria-label="Filtrar por estado de asistencia"
              value={stateAttendance}
              onChange={e => {
                setStateAttendance(e.target.value);
                resetToFirstPage();
              }}
            >
              <option value="">Todos los estados</option>
              {Object.keys(StateAttendance).map(value => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </Col>
        </Row>

        <div className="table-responsive">
          {attendanceList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th>FECHA</th>
                  <th>MATERIA</th>
                  <th>APRENDIZ</th>
                  <th>ESTADO</th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {attendanceList.map(attendance => (
                  <tr key={`entity-${attendance.id}`} data-cy="entityTable">
                    <td className="tabular-nums">{attendance.date ? attendance.date.toString() : ''}</td>
                    <td className="fw-bold">{attendance.classSection?.subjectName}</td>
                    <td>
                      {attendance.student?.firstName} {attendance.student?.firstLastName}
                    </td>
                    <td>
                      <StatusBadge variant={getAttendanceBadgeVariant(attendance.stateAttendance)} label={attendance.stateAttendance} />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        {attendance.stateAttendance !== 'JUSTIFICADA' ? (
                          <ActionLink to={`/attendance/${attendance.id}/edit`} icon="pencil-alt" title="Editar" />
                        ) : null}
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && <EmptyState message="No se encontraron registros de asistencia." />
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(attendanceList && attendanceList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Attendance;
