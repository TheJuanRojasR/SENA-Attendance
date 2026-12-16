import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'react-toastify';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import {
  ActionButton,
  ActionIconGroup,
  ActionLink,
  ConfirmModal,
  EmptyState,
  EntityCard,
  EntityPagination,
  FilterToolbar,
  PageHeader,
  StatusBadge,
} from 'app/shared/components';
import { IProgram } from 'app/shared/model/program.model';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { clearActivationWarning, getActiveEntities, getEntities, searchEntities, setActivated } from './program.reducer';

const SEARCH_DEBOUNCE_MS = 300;

export const Program = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [programToDeactivate, setProgramToDeactivate] = useState<IProgram | null>(null);

  const programList = useAppSelector(state => state.program.entities);
  const loading = useAppSelector(state => state.program.loading);
  const totalItems = useAppSelector(state => state.program.totalItems);
  const activationWarning = useAppSelector(state => state.program.activationWarning);

  useEffect(() => {
    if (activationWarning) {
      toast.warning(activationWarning);
      dispatch(clearActivationWarning());
    }
  }, [activationWarning]);

  const toggleActive = (program: IProgram) => () => {
    const nextStatus = !program.status;
    if (!nextStatus) {
      setProgramToDeactivate(program);
      return;
    }
    dispatch(setActivated({ id: program.id!, status: true }));
  };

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

  const filteredProgramList = programList
    ?.filter(program => program.name?.toLowerCase().includes(search.trim().toLowerCase()))
    .filter(program => (stateFilter === 'INACTIVE' ? program.status === false : true));

  const statusParam = stateFilter === 'ACTIVE' ? true : stateFilter === 'INACTIVE' ? false : undefined;

  const getAllEntities = () => {
    if (debouncedSearch) {
      dispatch(
        searchEntities({
          search: debouncedSearch,
          status: statusParam,
          page: paginationState.activePage - 1,
          size: paginationState.itemsPerPage,
          sort: `${paginationState.sort},${paginationState.order}`,
        }),
      );
    } else if (stateFilter === 'ACTIVE') {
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
        section="PROGRAMAS"
        title="Gestión de Programas"
        description="Administre el catálogo de programas ofrecidos. Puede crear nuevos programas, modificar sus características o gestionar su estado de disponibilidad."
        headingId="program-heading"
        headingDataCy="ProgramHeading"
        createTo="/program/new"
        createLabel="Crear Nuevo Programa"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre..."
          searchAriaLabel="Buscar programas"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar programas por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todos los programas</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredProgramList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('code')}>
                    CÓDIGO <FontAwesomeIcon icon={getSortIconByFieldName('code')} />
                  </th>
                  <th className="hand" onClick={sort('name')}>
                    NOMBRE <FontAwesomeIcon icon={getSortIconByFieldName('name')} />
                  </th>
                  <th className="hand" onClick={sort('status')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('status')} />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredProgramList.map(program => (
                  <tr key={`entity-${program.id}`} data-cy="entityTable">
                    <td>
                      <span className="badge-initials tabular-nums">{program.code}</span>
                    </td>
                    <td className="fw-bold">{program.name}</td>
                    <td>
                      <StatusBadge variant={program.status ? 'active' : 'inactive'} label={program.status ? 'Activo' : 'Inactivo'} />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink
                          to={`/program/${program.id}/edit?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="pencil-alt"
                          title="Editar"
                        />
                        <ActionButton
                          icon="power-off"
                          variant="power"
                          onClick={toggleActive(program)}
                          title={program.status ? 'Desactivar' : 'Reactivar'}
                        />
                        <ActionLink
                          to={`/program/${program.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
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
              <EmptyState message={<Translate contentKey="senaAttendanceApp.program.home.notFound">No Programs found</Translate>} />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(filteredProgramList && filteredProgramList.length > 0)}
        />
      </EntityCard>

      <ConfirmModal
        show={Boolean(programToDeactivate)}
        title="Desactivar programa"
        message={
          programToDeactivate
            ? `¿Deseas desactivar el programa "${programToDeactivate.name}"? Las fichas existentes, sus materias y asistencias no se verán afectadas.`
            : ''
        }
        confirmLabel="Desactivar"
        confirmVariant="danger"
        onCancel={() => setProgramToDeactivate(null)}
        onConfirm={() => {
          if (programToDeactivate?.id) {
            dispatch(setActivated({ id: programToDeactivate.id, status: false }));
          }
          setProgramToDeactivate(null);
        }}
      />
    </div>
  );
};

export default Program;
