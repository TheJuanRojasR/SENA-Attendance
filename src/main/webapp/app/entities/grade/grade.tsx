import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { TextFormat, Translate, getPaginationState } from 'react-jhipster';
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
  FilterToolbar,
  PageHeader,
  StatusBadge,
  StatusBadgeVariant,
} from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getActiveEntities, getEntities } from './grade.reducer';

const getGradeBadgeVariant = (state?: string): StatusBadgeVariant => {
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

export const Grade = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'PENDIENTE' | 'ACTIVA' | 'FINALIZADA' | 'APLAZADA' | 'CANCELADA'

  const gradeList = useAppSelector(state => state.grade.entities);
  const loading = useAppSelector(state => state.grade.loading);
  const totalItems = useAppSelector(state => state.grade.totalItems);

  // No existe un endpoint de búsqueda para fichas: se filtra en cliente sobre la página cargada.
  const normalizedSearch = search.trim().toLowerCase();
  const filteredGradeList = gradeList
    ?.filter(
      grade =>
        !normalizedSearch ||
        grade.code?.toLowerCase().includes(normalizedSearch) ||
        grade.program?.name?.toLowerCase().includes(normalizedSearch),
    )
    .filter(grade => (stateFilter === 'ALL' ? true : grade.state === stateFilter));

  const getAllEntities = () => {
    if (stateFilter === 'ACTIVA') {
      dispatch(getActiveEntities());
    } else {
      dispatch(
        getEntities({
          page: paginationState.activePage - 1,
          size: paginationState.itemsPerPage,
          sort: `${paginationState.sort},${paginationState.order}`,
        }),
      );
    }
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
  }, [paginationState.activePage, paginationState.order, paginationState.sort, stateFilter]);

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
        section="FICHAS"
        title="Gestión de Fichas"
        description="Administre las fichas (grupos) de formación. Gestione su estado, fechas de inicio y fin, programa asociado y demás configuraciones."
        headingId="grade-heading"
        headingDataCy="GradeHeading"
        createTo="/grade/new"
        createLabel="Crear Nueva Ficha"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por código o programa..."
          searchAriaLabel="Buscar fichas"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar fichas por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todas</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="ACTIVA">Activas</option>
            <option value="FINALIZADA">Finalizadas</option>
            <option value="APLAZADA">Aplazadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredGradeList && filteredGradeList.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('code')}>
                    CÓDIGO <FontAwesomeIcon icon={getSortIconByFieldName('code')} />
                  </th>
                  <th className="hand" onClick={sort('state')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('state')} />
                  </th>
                  <th className="hand" onClick={sort('startDate')}>
                    FECHA INICIO <FontAwesomeIcon icon={getSortIconByFieldName('startDate')} />
                  </th>
                  <th className="hand" onClick={sort('endDate')}>
                    FECHA FIN <FontAwesomeIcon icon={getSortIconByFieldName('endDate')} />
                  </th>
                  <th>PROGRAMA</th>
                  <th>MODALIDAD</th>
                  <th>JORNADA</th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {filteredGradeList.map(grade => {
                  const isCancelled = grade.state === 'CANCELADA';
                  return (
                    <tr key={`entity-${grade.id}`} data-cy="entityTable">
                      <td>
                        <span className="badge-initials tabular-nums">{grade.code}</span>
                      </td>
                      <td>
                        <StatusBadge
                          variant={getGradeBadgeVariant(grade.state)}
                          label={<Translate contentKey={`senaAttendanceApp.StateGrade.${grade.state}`} />}
                        />
                      </td>
                      <td className="tabular-nums">
                        {grade.startDate ? <TextFormat type="date" value={grade.startDate} format={APP_LOCAL_DATE_FORMAT} /> : null}
                      </td>
                      <td className="tabular-nums">
                        {grade.endDate ? <TextFormat type="date" value={grade.endDate} format={APP_LOCAL_DATE_FORMAT} /> : null}
                      </td>
                      <td>{grade.program ? <Link to={`/program/${grade.program.id}`}>{grade.program.name}</Link> : null}</td>
                      <td>{grade.modality ? <Link to={`/modality/${grade.modality.id}`}>{grade.modality.name}</Link> : null}</td>
                      <td>{grade.timeSlot ? <Link to={`/time-slot/${grade.timeSlot.id}`}>{grade.timeSlot.name}</Link> : null}</td>
                      <td className="text-end">
                        <ActionIconGroup>
                          <ActionLink to={`/grade/${grade.id}`} icon="eye" title="Ver" />
                          <ActionLink
                            to={`/grade/${grade.id}/edit?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                            icon="pencil-alt"
                            title={isCancelled ? 'Ficha cancelada: solo lectura' : 'Editar'}
                            disabled={isCancelled}
                          />
                          <ActionLink
                            to={`/grade/${grade.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                            icon="trash"
                            variant="delete"
                            title="Eliminar"
                          />
                        </ActionIconGroup>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          ) : (
            !loading && <EmptyState message={<Translate contentKey="senaAttendanceApp.grade.home.notFound">No Grades found</Translate>} />
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={stateFilter !== 'ACTIVA' && Boolean(filteredGradeList && filteredGradeList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Grade;
