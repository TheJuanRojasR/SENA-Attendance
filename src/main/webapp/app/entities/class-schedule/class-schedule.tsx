import React, { useEffect, useState } from 'react';
import { Button, Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { ActionIconGroup, ActionLink, EmptyState, EntityCard, EntityPagination, PageHeader } from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './class-schedule.reducer';

export const ClassSchedule = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );

  const classScheduleList = useAppSelector(state => state.classSchedule.entities);
  const loading = useAppSelector(state => state.classSchedule.loading);
  const totalItems = useAppSelector(state => state.classSchedule.totalItems);

  const getAllEntities = () => {
    dispatch(
      getEntities({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
      }),
    );
  };

  const sortEntities = () => {
    getAllEntities();
    const endURL = `?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`;
    if (pageLocation.search !== endURL) {
      navigate(`${pageLocation.pathname}${endURL}`);
    }
  };

  useEffect(() => {
    sortEntities();
  }, [paginationState.activePage, paginationState.order, paginationState.sort]);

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

  const sort = p => () => {
    setPaginationState({
      ...paginationState,
      order: paginationState.order === ASC ? DESC : ASC,
      sort: p,
    });
  };

  const handlePagination = currentPage =>
    setPaginationState({
      ...paginationState,
      activePage: currentPage,
    });

  const handleSyncList = () => {
    sortEntities();
  };

  const getSortIconByFieldName = (fieldName: string) => {
    const sortFieldName = paginationState.sort;
    const { order } = paginationState;
    if (sortFieldName !== fieldName) {
      return faSort;
    }
    return order === ASC ? faSortUp : faSortDown;
  };

  return (
    <div>
      <PageHeader
        section="HORARIOS"
        title={<Translate contentKey="senaAttendanceApp.classSchedule.home.title">Horarios</Translate>}
        description="Consulte los horarios asignados por competencia y trimestre. Para crearlos o editarlos, ingrese a la pestaña Competencias dentro de la ficha."
        headingId="class-schedule-heading"
        headingDataCy="ClassScheduleHeading"
        actions={
          <Button type="button" className="btn-sena-outline" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} />
            <Translate contentKey="senaAttendanceApp.classSchedule.home.refreshListLabel">Actualizar</Translate>
          </Button>
        }
      />

      <EntityCard>
        <div className="alert alert-info mb-3">
          Los horarios se crean y editan desde la ficha: abra la ficha, vaya a la pestaña &quot;Competencias&quot; y edite la materia. Esta
          pantalla es solo de consulta.
        </div>

        <div className="table-responsive">
          {classScheduleList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('dayOfWeek')}>
                    <Translate contentKey="senaAttendanceApp.classSchedule.dayOfWeek">Día</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('dayOfWeek')} />
                  </th>
                  <th className="hand" onClick={sort('startTime')}>
                    <Translate contentKey="senaAttendanceApp.classSchedule.startTime">Hora inicio</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('startTime')} />
                  </th>
                  <th className="hand" onClick={sort('endTime')}>
                    <Translate contentKey="senaAttendanceApp.classSchedule.endTime">Hora fin</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('endTime')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.classSchedule.trimester">Trimestre</Translate>
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.classSchedule.classSection">Materia</Translate>
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {classScheduleList.map(classSchedule => (
                  <tr key={`entity-${classSchedule.id}`} data-cy="entityTable">
                    <td className="fw-bold">
                      <Translate contentKey={`senaAttendanceApp.DayOfWeek.${classSchedule.dayOfWeek}`} />
                    </td>
                    <td className="tabular-nums">{classSchedule.startTime}</td>
                    <td className="tabular-nums">{classSchedule.endTime}</td>
                    <td>
                      {classSchedule.trimester ? (
                        <Link to={`/trimester/${classSchedule.trimester.id}`}>{classSchedule.trimester.name}</Link>
                      ) : null}
                    </td>
                    <td>
                      {classSchedule.classSection ? (
                        <Link to={`/class-section/${classSchedule.classSection.id}`}>{classSchedule.classSection.subjectName}</Link>
                      ) : null}
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/class-schedule/${classSchedule.id}`} icon="eye" title="Ver" data-cy="entityDetailsButton" />
                        <ActionLink
                          to={`/class-schedule/${classSchedule.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="trash"
                          variant="delete"
                          title="Eliminar"
                          data-cy="entityDeleteButton"
                        />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState
                message={<Translate contentKey="senaAttendanceApp.classSchedule.home.notFound">No Class Schedules found</Translate>}
              />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(classScheduleList && classScheduleList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default ClassSchedule;
