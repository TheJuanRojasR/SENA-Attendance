import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { TextFormat, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { APP_LOCAL_DATE_FORMAT } from 'app/config/constants';
import { useAppDispatch, useAppSelector } from 'app/config/store';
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
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './justification.reducer';

const getPartBadgeVariant = (state?: string | null): StatusBadgeVariant => {
  switch (state) {
    case 'ACEPTADA':
      return 'active';
    case 'RECHAZADA':
      return 'danger';
    case 'PENDIENTE':
      return 'pending';
    default:
      return 'inactive';
  }
};

export const Justification = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'startDate'), pageLocation.search),
  );

  const justificationList = useAppSelector(state => state.justification.entities);
  const loading = useAppSelector(state => state.justification.loading);
  const totalItems = useAppSelector(state => state.justification.totalItems);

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
        section="JUSTIFICACIONES"
        title="Mis justificaciones"
        description="Consulta el estado de tus justificaciones de inasistencia. Cada materia afectada se decide por separado."
        headingId="justification-heading"
        headingDataCy="JustificationHeading"
        createTo="/justification/new"
        createLabel="Justificar fallas"
        createDataCy="entityCreateButton"
      />

      <EntityCard>
        <div className="table-responsive">
          {justificationList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('startDate')}>
                    PERÍODO <FontAwesomeIcon icon={getSortIconByFieldName('startDate')} />
                  </th>
                  <th>MATERIAS AFECTADAS</th>
                  <th>TIPO</th>
                  <th>PLAZO</th>
                  <th>ESTADO DE LAS PARTES</th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {justificationList.map(justification => (
                  <tr key={`entity-${justification.id}`} data-cy="entityTable">
                    <td className="tabular-nums fw-bold">
                      <Link to={`/justification/${justification.id}`}>
                        {justification.startDate ? (
                          <TextFormat type="date" value={justification.startDate} format={APP_LOCAL_DATE_FORMAT} />
                        ) : null}
                        {' – '}
                        {justification.endDate ? (
                          <TextFormat type="date" value={justification.endDate} format={APP_LOCAL_DATE_FORMAT} />
                        ) : null}
                      </Link>
                    </td>
                    <td>{(justification.detailses ?? []).map(d => d.classSection?.subjectName).join(', ')}</td>
                    <td>{justification.justificationType?.name}</td>
                    <td>
                      {justification.onTime === undefined ? null : (
                        <StatusBadge
                          variant={justification.onTime ? 'active' : 'danger'}
                          label={justification.onTime ? 'En tiempo' : 'Fuera de tiempo'}
                        />
                      )}
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {(justification.detailses ?? []).map(d => (
                          <StatusBadge
                            key={d.id}
                            variant={getPartBadgeVariant(d.stateJustification)}
                            label={`${d.classSection?.subjectName ?? 'Materia'}: ${d.stateJustification}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink
                          to={`/justification/${justification.id}`}
                          icon="eye"
                          title="Ver detalle"
                          data-cy="entityDetailsButton"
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
                message="Aún no has presentado justificaciones"
                description='Si tienes fallas registradas, puedes justificarlas con el botón "Justificar fallas".'
              />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(justificationList && justificationList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Justification;
