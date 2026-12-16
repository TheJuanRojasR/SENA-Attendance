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

import { getActiveEntities, getEntities } from './modality.reducer';

export const Modality = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  const modalityList = useAppSelector(state => state.modality.entities);
  const loading = useAppSelector(state => state.modality.loading);
  const totalItems = useAppSelector(state => state.modality.totalItems);

  // GET /api/modalities no admite búsqueda por servidor: el nombre se filtra sobre la página
  // actual, ya cargada y paginada de verdad (page/size/sort van al backend).
  const filteredModalityList = modalityList
    ?.filter(modality => modality.name?.toLowerCase().includes(search.trim().toLowerCase()))
    .filter(modality => (stateFilter === 'INACTIVE' ? !modality.isActive : true));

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
        section="MODALIDADES"
        title="Gestión de Modalidades"
        description="Administre los tipos y modalidades de formación ofertadas en el centro institucional (Presencial, Virtual, Mixta, etc.). Configure disponibilidad y estados."
        headingId="modality-heading"
        headingDataCy="ModalityHeading"
        createTo="/modality/new"
        createLabel="Crear Nueva Modalidad"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre..."
          searchAriaLabel="Buscar modalidades"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar modalidades por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todas las modalidades</option>
            <option value="ACTIVE">Activas</option>
            <option value="INACTIVE">Inactivas</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredModalityList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('name')}>
                    NOMBRE <FontAwesomeIcon icon={getSortIconByFieldName('name')} />
                  </th>
                  <th className="hand" onClick={sort('isActive')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('isActive')} />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredModalityList.map(modality => (
                  <tr key={`entity-${modality.id}`} data-cy="entityTable">
                    <td className="fw-bold">{modality.name}</td>
                    <td>
                      <StatusBadge variant={modality.isActive ? 'active' : 'inactive'} label={modality.isActive ? 'Activo' : 'Inactivo'} />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/modality/${modality.id}/edit`} icon="pencil-alt" title="Editar" />
                        <ActionLink to={`/modality/${modality.id}/delete`} icon="trash" variant="delete" title="Eliminar" />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState message={<Translate contentKey="senaAttendanceApp.modality.home.notFound">No Modalities found</Translate>} />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={stateFilter !== 'ACTIVE' && Boolean(filteredModalityList && filteredModalityList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Modality;
