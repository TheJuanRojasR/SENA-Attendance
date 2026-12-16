import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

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

import { getActiveEntities, getEntities } from './time-slot.reducer';

export const TimeSlot = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  const timeSlotList = useAppSelector(state => state.timeSlot.entities);
  const loading = useAppSelector(state => state.timeSlot.loading);
  const totalItems = useAppSelector(state => state.timeSlot.totalItems);

  // GET /api/time-slots no admite búsqueda por servidor: el nombre se filtra sobre la página
  // actual, ya cargada y paginada de verdad (page/size/sort van al backend).
  const filteredTimeSlotList = timeSlotList
    ?.filter(timeSlot => timeSlot.name?.toLowerCase().includes(search.trim().toLowerCase()))
    .filter(timeSlot => (stateFilter === 'INACTIVE' ? !timeSlot.isActive : true));

  const getAllEntities = () => {
    if (stateFilter === 'ACTIVE') {
      dispatch(getActiveEntities({ sort: `${paginationState.sort},${paginationState.order}` }));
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
        section="JORNADAS"
        title="Gestión de Jornadas"
        description="Administre jornadas académicas y franjas horarias de formación del centro formativo. Configure horarios, habilite o deshabilite turnos según la disponibilidad."
        headingId="time-slot-heading"
        headingDataCy="TimeSlotHeading"
        createTo="/time-slot/new"
        createLabel="Crear Nueva Jornada"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre..."
          searchAriaLabel="Buscar jornadas"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar jornadas por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todas las jornadas</option>
            <option value="ACTIVE">Activas</option>
            <option value="INACTIVE">Inactivas</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredTimeSlotList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('name')}>
                    NOMBRE <FontAwesomeIcon icon={getSortIconByFieldName('name')} />
                  </th>
                  <th className="hand" onClick={sort('startTime')}>
                    HORA INICIO <FontAwesomeIcon icon={getSortIconByFieldName('startTime')} />
                  </th>
                  <th className="hand" onClick={sort('endTime')}>
                    HORA FIN <FontAwesomeIcon icon={getSortIconByFieldName('endTime')} />
                  </th>
                  <th className="hand" onClick={sort('isActive')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('isActive')} />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredTimeSlotList.map(timeSlot => (
                  <tr key={`entity-${timeSlot.id}`} data-cy="entityTable">
                    <td className="fw-bold">{timeSlot.name}</td>
                    <td className="tabular-nums">{timeSlot.startTime}</td>
                    <td className="tabular-nums">{timeSlot.endTime}</td>
                    <td>
                      <StatusBadge variant={timeSlot.isActive ? 'active' : 'inactive'} label={timeSlot.isActive ? 'Activo' : 'Inactivo'} />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/time-slot/${timeSlot.id}/edit`} icon="pencil-alt" title="Editar" />
                        <ActionLink
                          to={`/time-slot/${timeSlot.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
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
              <EmptyState message={<Translate contentKey="senaAttendanceApp.timeSlot.home.notFound">No Time Slots found</Translate>} />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={stateFilter !== 'ACTIVE' && Boolean(filteredTimeSlotList && filteredTimeSlotList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default TimeSlot;
