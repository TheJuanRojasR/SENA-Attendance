import './user-management.scss';

import React, { useEffect, useState } from 'react';
import { Form, Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faEnvelope } from '@fortawesome/free-solid-svg-icons';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import {
  ActionButton,
  ActionIconGroup,
  ActionLink,
  EmptyState,
  EntityCard,
  EntityPagination,
  FilterToolbar,
  PageHeader,
  StatusBadge,
  type StatusBadgeVariant,
} from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getUsersAsAdmin, resendCredentials, setUserActivated } from './user-management.reducer';

const ROLE_LABELS: Record<string, string> = {
  ROLE_ADMIN: 'Administrador',
  ROLE_INSTRUCTOR: 'Instructor',
  ROLE_APPRENTICE: 'Aprendiz',
};

const getRoleLabel = (authority: string): string => ROLE_LABELS[authority] ?? authority;

const getRoleVariant = (authority: string): StatusBadgeVariant => {
  if (authority === 'ROLE_ADMIN') {
    return 'info';
  }
  if (authority === 'ROLE_INSTRUCTOR') {
    return 'active';
  }
  return 'inactive';
};

export const UserManagement = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [pagination, setPagination] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Búsqueda con debounce: el backend pagina por término (GET /api/admin/users/search),
  // así que cada tecleo dispararía una petición si no se espera una pausa.
  useEffect(() => {
    const handle = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const getUsersFromProps = () => {
    dispatch(
      getUsersAsAdmin({
        page: pagination.activePage - 1,
        size: pagination.itemsPerPage,
        sort: `${pagination.sort},${pagination.order}`,
        search,
        role: roleFilter || undefined,
      }),
    );
    const endURL = `?page=${pagination.activePage}&sort=${pagination.sort},${pagination.order}`;
    if (pageLocation.search !== endURL) {
      navigate(`${pageLocation.pathname}${endURL}`);
    }
  };

  useEffect(() => {
    getUsersFromProps();
  }, [pagination.activePage, pagination.order, pagination.sort, search, roleFilter]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPagination(prev => ({ ...prev, activePage: 1 }));
  };

  const handleRoleFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setRoleFilter(event.target.value);
    setPagination(prev => ({ ...prev, activePage: 1 }));
  };

  useEffect(() => {
    const params = new URLSearchParams(pageLocation.search);
    const page = params.get('page');
    const sortParam = params.get(SORT);
    if (page && sortParam) {
      const sortSplit = sortParam.split(',');
      setPagination(prev => ({
        ...prev,
        activePage: +page,
        sort: sortSplit[0],
        order: sortSplit[1],
      }));
    }
  }, [pageLocation.search]);

  const sort = (p: string) => () =>
    setPagination(prev => ({
      ...prev,
      order: prev.order === ASC ? DESC : ASC,
      sort: p,
    }));

  const handlePagination = (currentPage: number) =>
    setPagination(prev => ({
      ...prev,
      activePage: currentPage,
    }));

  const toggleActive = user => () => {
    dispatch(setUserActivated({ documentNumber: user.documentNumber, activated: !user.activated }));
  };

  const handleResendCredentials = user => () => {
    dispatch(resendCredentials(user.documentNumber));
  };

  const users = useAppSelector(state => state.userManagement.users);
  const authorities = useAppSelector(state => state.userManagement.authorities);
  const totalItems = useAppSelector(state => state.userManagement.totalItems);
  const loading = useAppSelector(state => state.userManagement.loading);

  return (
    <div>
      <PageHeader
        section="ADMINISTRACIÓN"
        headingId="user-management-page-heading"
        headingDataCy="UserManagementHeading"
        title={<Translate contentKey="userManagement.home.title">User Management</Translate>}
        description="Administra el acceso y roles de los usuarios del sistema. Crea, edita o desactiva cuentas según los requerimientos institucionales."
        createTo="new"
        createLabel={<Translate contentKey="userManagement.home.createLabel">Create a new user</Translate>}
        createDataCy="entityCreateButton"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={searchInput}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Buscar por nombre, email o documento..."
          searchAriaLabel="Buscar usuarios"
        >
          <span className="filter-toolbar-label">Rol</span>
          <Form.Select
            name="role"
            className="filter-toolbar-select"
            aria-label="Filtrar por rol"
            value={roleFilter}
            onChange={handleRoleFilterChange}
          >
            <option value="">Todos los roles</option>
            {authorities.map(rol => (
              <option value={rol} key={rol}>
                {getRoleLabel(rol)}
              </option>
            ))}
          </Form.Select>
        </FilterToolbar>

        {users?.length > 0 ? (
          <>
            <Table responsive className="custom-table">
              <thead>
                <tr>
                  <th className="hand" onClick={sort('id')}>
                    NOMBRE
                  </th>
                  <th className="hand" onClick={sort('documentNumber')}>
                    DOCUMENTO
                  </th>
                  <th className="hand" onClick={sort('email')}>
                    EMAIL
                  </th>
                  <th>ROL</th>
                  <th>ESTADO</th>
                  <th id="modified-date-sort" className="text-end">
                    ACCIONES
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, i) => (
                  <tr id={user.login} key={`user-${user.id ?? i}`} data-cy="entityTable">
                    <td className="fw-semibold">{user.fullName || user.login}</td>
                    <td className="tabular-nums">{user.documentNumber || '—'}</td>
                    <td>{user.email || '—'}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {user.authorities?.map((authority, j) => (
                          <StatusBadge key={`user-auth-${i}-${j}`} variant={getRoleVariant(authority)} label={getRoleLabel(authority)} />
                        ))}
                      </div>
                    </td>
                    <td>
                      <StatusBadge
                        variant={user.activated ? 'active' : 'inactive'}
                        label={
                          <Translate contentKey={user.activated ? 'userManagement.activated' : 'userManagement.deactivated'}>
                            {user.activated ? 'Activated' : 'Deactivated'}
                          </Translate>
                        }
                      />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`${user.login}/edit`} icon="pencil-alt" title="Editar usuario" data-cy="entityEditButton" />
                        <ActionButton
                          icon="power-off"
                          variant="power"
                          onClick={toggleActive(user)}
                          title={user.activated ? 'Desactivar usuario' : 'Activar usuario'}
                        />
                        <ActionButton icon={faEnvelope} onClick={handleResendCredentials(user)} title="Reenviar credenciales" />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <EntityPagination
              activePage={pagination.activePage}
              totalItems={totalItems}
              itemsPerPage={pagination.itemsPerPage}
              onSelect={handlePagination}
              visible={totalItems > 0 && users.length > 0}
            />
          </>
        ) : !loading ? (
          <EmptyState
            icon="users"
            message="No se encontraron usuarios"
            description="Intenta ajustar los filtros de búsqueda o crea un nuevo usuario."
          />
        ) : null}
      </EntityCard>
    </div>
  );
};

export default UserManagement;
