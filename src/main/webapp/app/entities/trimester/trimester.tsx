import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { TextFormat, Translate, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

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
} from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities, searchEntities } from './trimester.reducer';

const SEARCH_DEBOUNCE_MS = 300;

export const Trimester = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'FUTURO' | 'ACTIVO' | 'CERRADO'

  const trimesterList = useAppSelector(state => state.trimester.entities);
  const loading = useAppSelector(state => state.trimester.loading);
  const totalItems = useAppSelector(state => state.trimester.totalItems);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [search]);

  // Vuelve a la primera página cuando cambian los filtros, para no quedar en una página vacía.
  useEffect(() => {
    if (paginationState.activePage !== 1) {
      setPaginationState({ ...paginationState, activePage: 1 });
    }
  }, [debouncedSearch, stateFilter]);

  const statusParam = stateFilter !== 'ALL' ? stateFilter : undefined;

  const getAllEntities = () => {
    if (debouncedSearch || statusParam) {
      dispatch(
        searchEntities({
          search: debouncedSearch || undefined,
          status: statusParam,
          page: paginationState.activePage - 1,
          size: paginationState.itemsPerPage,
          sort: `${paginationState.sort},${paginationState.order}`,
        }),
      );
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
  }, [paginationState.activePage, paginationState.order, paginationState.sort, stateFilter, debouncedSearch]);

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
        section="TRIMESTRES"
        title="Gestión de Trimestres"
        description="Administre y programe los trimestres académicos, rangos de fechas lectivas y estado operativo para la formación institucional SENA."
        headingId="trimester-heading"
        headingDataCy="TrimesterHeading"
        createTo="/trimester/new"
        createLabel="Crear Nuevo Trimestre"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre o año..."
          searchAriaLabel="Buscar trimestres"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar trimestres por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todos los trimestres</option>
            <option value="FUTURO">Futuros</option>
            <option value="ACTIVO">Activos</option>
            <option value="CERRADO">Cerrados</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {trimesterList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('name')}>
                    NOMBRE <FontAwesomeIcon icon={getSortIconByFieldName('name')} />
                  </th>
                  <th className="hand" onClick={sort('startDate')}>
                    FECHA INICIO <FontAwesomeIcon icon={getSortIconByFieldName('startDate')} />
                  </th>
                  <th className="hand" onClick={sort('endDate')}>
                    FECHA FIN <FontAwesomeIcon icon={getSortIconByFieldName('endDate')} />
                  </th>
                  <th className="hand" onClick={sort('status')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('status')} />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {trimesterList.map(trimester => (
                  <tr key={`entity-${trimester.id}`} data-cy="entityTable">
                    <td className="fw-bold">{trimester.name}</td>
                    <td className="tabular-nums">
                      {trimester.startDate ? <TextFormat type="date" value={trimester.startDate} format={APP_LOCAL_DATE_FORMAT} /> : null}
                    </td>
                    <td className="tabular-nums">
                      {trimester.endDate ? <TextFormat type="date" value={trimester.endDate} format={APP_LOCAL_DATE_FORMAT} /> : null}
                    </td>
                    <td>
                      {trimester.status === 'ACTIVO' ? (
                        <StatusBadge variant="active" label="Activo" />
                      ) : trimester.status === 'FUTURO' ? (
                        <StatusBadge variant="pending" label="Futuro" />
                      ) : (
                        <StatusBadge variant="inactive" label="Cerrado" />
                      )}
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink
                          to={`/trimester/${trimester.id}/edit?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="pencil-alt"
                          title="Editar"
                        />
                        <ActionLink
                          to={`/trimester/${trimester.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="trash"
                          variant="delete"
                          title="Eliminar"
                        />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState message={<Translate contentKey="senaAttendanceApp.trimester.home.notFound">No Trimesters found</Translate>} />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(trimesterList && trimesterList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Trimester;
