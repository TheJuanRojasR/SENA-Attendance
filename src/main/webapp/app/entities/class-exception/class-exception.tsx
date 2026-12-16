import React, { useEffect, useState } from 'react';
import { Button, Table } from 'react-bootstrap';
import { TextFormat, Translate, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { APP_LOCAL_DATE_FORMAT } from 'app/config/constants';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import { ActionIconGroup, ActionLink, EmptyState, EntityCard, EntityPagination, PageHeader } from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './class-exception.reducer';

export const ClassException = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );

  const classExceptionList = useAppSelector(state => state.classException.entities);
  const loading = useAppSelector(state => state.classException.loading);
  const totalItems = useAppSelector(state => state.classException.totalItems);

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
        section="EXCEPCIONES"
        title={<Translate contentKey="senaAttendanceApp.classException.home.title">Fechas no lectivas</Translate>}
        description="Registre días sin formación (festivos o jornadas institucionales) por materia para excluirlos de la toma de asistencia."
        headingId="class-exception-heading"
        headingDataCy="ClassExceptionHeading"
        createTo="/class-exception/new"
        createLabel={<Translate contentKey="senaAttendanceApp.classException.home.createLabel">Crear Excepción</Translate>}
        createDataCy="entityCreateButton"
        actions={
          <Button type="button" className="btn-sena-outline" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} />
            <Translate contentKey="senaAttendanceApp.classException.home.refreshListLabel">Actualizar</Translate>
          </Button>
        }
      />

      <EntityCard>
        <div className="table-responsive">
          {classExceptionList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('date')}>
                    <Translate contentKey="senaAttendanceApp.classException.date">Fecha</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('date')} />
                  </th>
                  <th className="hand" onClick={sort('reason')}>
                    <Translate contentKey="senaAttendanceApp.classException.reason">Motivo</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('reason')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.classException.classSection">Materia</Translate>
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {classExceptionList.map(classException => (
                  <tr key={`entity-${classException.id}`} data-cy="entityTable">
                    <td className="tabular-nums fw-bold">
                      {classException.date ? <TextFormat type="date" value={classException.date} format={APP_LOCAL_DATE_FORMAT} /> : null}
                    </td>
                    <td>{classException.reason}</td>
                    <td>
                      {classException.classSection ? (
                        <Link to={`/class-section/${classException.classSection.id}`}>{classException.classSection.subjectName}</Link>
                      ) : null}
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/class-exception/${classException.id}`} icon="eye" title="Ver" data-cy="entityDetailsButton" />
                        <ActionLink
                          to={`/class-exception/${classException.id}/edit?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="pencil-alt"
                          title="Editar"
                          data-cy="entityEditButton"
                        />
                        <ActionLink
                          to={`/class-exception/${classException.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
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
                message={<Translate contentKey="senaAttendanceApp.classException.home.notFound">No Class Exceptions found</Translate>}
              />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(classExceptionList && classExceptionList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default ClassException;
