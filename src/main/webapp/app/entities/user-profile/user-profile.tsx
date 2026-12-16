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

import { getEntities } from './user-profile.reducer';

export const UserProfile = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );

  const userProfileList = useAppSelector(state => state.userProfile.entities);
  const loading = useAppSelector(state => state.userProfile.loading);
  const totalItems = useAppSelector(state => state.userProfile.totalItems);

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
        section="USUARIOS"
        headingId="user-profile-heading"
        headingDataCy="UserProfileHeading"
        title={<Translate contentKey="senaAttendanceApp.userProfile.home.title">User Profiles</Translate>}
        description="Consulta y administra los perfiles personales vinculados a las cuentas del sistema."
        createTo="/user-profile/new"
        createLabel={<Translate contentKey="senaAttendanceApp.userProfile.home.createLabel">Create new User Profile</Translate>}
        createDataCy="entityCreateButton"
        actions={
          <Button variant="outline-secondary" className="btn-sena-secondary" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} className="me-2" />
            <Translate contentKey="senaAttendanceApp.userProfile.home.refreshListLabel">Refresh List</Translate>
          </Button>
        }
      />

      <EntityCard>
        {userProfileList?.length > 0 ? (
          <>
            <Table responsive className="custom-table">
              <thead>
                <tr>
                  <th className="hand" onClick={sort('firstName')}>
                    NOMBRE COMPLETO <FontAwesomeIcon icon={getSortIconByFieldName('firstName')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.userProfile.documentType">Document Type</Translate>
                  </th>
                  <th className="hand" onClick={sort('documentNumber')}>
                    <Translate contentKey="senaAttendanceApp.userProfile.documentNumber">Document Number</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('documentNumber')} />
                  </th>
                  <th className="hand" onClick={sort('phoneNumber')}>
                    <Translate contentKey="senaAttendanceApp.userProfile.phoneNumber">Phone Number</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('phoneNumber')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.userProfile.user">User</Translate>
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {userProfileList.map(userProfile => {
                  const fullName = [userProfile.firstName, userProfile.middleName, userProfile.firstLastName, userProfile.secondLastName]
                    .filter(Boolean)
                    .join(' ');
                  const querySuffix = `?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`;

                  return (
                    <tr key={`entity-${userProfile.id}`} data-cy="entityTable">
                      <td className="fw-semibold">{fullName || '—'}</td>
                      <td>
                        {userProfile.documentType ? (
                          <Link to={`/document-type/${userProfile.documentType.id}`} className="badge-initials text-decoration-none">
                            {userProfile.documentType.initials || userProfile.documentType.name}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="tabular-nums">{userProfile.documentNumber || '—'}</td>
                      <td className="tabular-nums">{userProfile.phoneNumber || '—'}</td>
                      <td>{userProfile.user ? userProfile.user.login : '—'}</td>
                      <td className="text-end">
                        <ActionIconGroup>
                          <ActionLink to={`/user-profile/${userProfile.id}`} icon="eye" title="Ver perfil" data-cy="entityDetailsButton" />
                          <ActionLink
                            to={`/user-profile/${userProfile.id}/edit${querySuffix}`}
                            icon="pencil-alt"
                            title="Editar perfil"
                            data-cy="entityEditButton"
                          />
                          <ActionLink
                            to={`/user-profile/${userProfile.id}/delete${querySuffix}`}
                            icon="trash"
                            variant="delete"
                            title="Eliminar perfil"
                            data-cy="entityDeleteButton"
                          />
                        </ActionIconGroup>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <EntityPagination
              activePage={paginationState.activePage}
              totalItems={totalItems}
              itemsPerPage={paginationState.itemsPerPage}
              onSelect={handlePagination}
              visible={userProfileList.length > 0}
            />
          </>
        ) : !loading ? (
          <EmptyState
            icon="users"
            message="No hay perfiles registrados"
            description="Crea un perfil de usuario o ajusta los criterios de consulta."
          />
        ) : null}
      </EntityCard>
    </div>
  );
};

export default UserProfile;
