import React, { useEffect } from 'react';
import { Button, Col, FormText, Row } from 'react-bootstrap';
import { Translate, ValidatedField, ValidatedForm, translate } from 'react-jhipster';
import { Link, useNavigate } from 'react-router';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getActiveEntities as getActiveDocumentTypes } from 'app/entities/document-type/document-type.reducer';
import { getEntities as getGrades } from 'app/entities/grade/grade.reducer';
import { EntityCard, PageHeader } from 'app/shared/components';

import { enrollApprentice, reset } from './apprentice.reducer';

// UC008: esta pantalla solo vincula (no existe edición: no hay PUT/PATCH genérico para
// Apprentice). El aprendiz se identifica por tipo y número de documento, no por su perfil.
export const ApprenticeUpdate = () => {
  const dispatch = useAppDispatch();

  const navigate = useNavigate();

  const documentTypes = useAppSelector(state => state.documentType.entities);
  const grades = useAppSelector(state => state.grade.entities);
  const updating = useAppSelector(state => state.apprentice.updating);
  const updateSuccess = useAppSelector(state => state.apprentice.updateSuccess);

  const handleClose = () => {
    navigate('/apprentice');
  };

  useEffect(() => {
    dispatch(reset());
    dispatch(getGrades({}));
    dispatch(getActiveDocumentTypes());
  }, []);

  useEffect(() => {
    if (updateSuccess) {
      handleClose();
    }
  }, [updateSuccess]);

  const saveEntity = values => {
    dispatch(
      enrollApprentice({
        documentTypeId: values.documentTypeId,
        documentNumber: values.documentNumber,
        gradeId: values.grade,
      }),
    );
  };

  return (
    <div>
      <PageHeader
        section="APRENDICES"
        title={<Translate contentKey="senaAttendanceApp.apprentice.home.createOrEditLabel">Vincular aprendiz</Translate>}
        description="Busque al aprendiz por su tipo y número de documento para matricularlo en una ficha activa."
        headingId="senaAttendanceApp.apprentice.home.createOrEditLabel"
        headingDataCy="ApprenticeCreateUpdateHeading"
      />

      <Row className="justify-content-center">
        <Col lg="8">
          <EntityCard>
            <ValidatedForm onSubmit={saveEntity}>
              <ValidatedField
                id="apprentice-documentTypeId"
                name="documentTypeId"
                data-cy="documentTypeId"
                label="Tipo de documento"
                type="select"
                validate={{
                  required: { value: true, message: translate('entity.validation.required') },
                }}
              >
                <option value="" key="0">
                  Seleccione tipo de documento...
                </option>
                {documentTypes
                  ? documentTypes.map(dt => (
                      <option value={dt.id} key={dt.id}>
                        {dt.initials} — {dt.name}
                      </option>
                    ))
                  : null}
              </ValidatedField>

              <ValidatedField
                label={translate('senaAttendanceApp.apprentice.documentNumber')}
                id="apprentice-documentNumber"
                name="documentNumber"
                data-cy="documentNumber"
                type="text"
                validate={{
                  required: { value: true, message: translate('entity.validation.required') },
                  maxLength: { value: 30, message: translate('entity.validation.maxlength', { max: 30 }) },
                  validate: v => /^\d+$/.test(v) || translate('entity.validation.number'),
                }}
              />
              <FormText className="d-block mb-3">Número de documento del aprendiz ya registrado (UC001). Solo dígitos.</FormText>

              <ValidatedField
                id="apprentice-grade"
                name="grade"
                data-cy="grade"
                label={translate('senaAttendanceApp.apprentice.grade')}
                type="select"
                required
                validate={{ required: { value: true, message: translate('entity.validation.required') } }}
              >
                <option value="" key="0">
                  Seleccione ficha...
                </option>
                {grades
                  ? grades.map(otherEntity => (
                      <option value={otherEntity.id} key={otherEntity.id}>
                        {otherEntity.code}
                      </option>
                    ))
                  : null}
              </ValidatedField>
              <FormText className="d-block mb-4">
                <Translate contentKey="entity.validation.required">This field is required.</Translate>
              </FormText>

              <div className="d-flex flex-wrap gap-2">
                <Button
                  as={Link as any}
                  id="cancel-save"
                  data-cy="entityCreateCancelButton"
                  to="/apprentice"
                  replace
                  variant="outline-secondary"
                >
                  <FontAwesomeIcon icon="arrow-left" className="me-2" />
                  <Translate contentKey="entity.action.back">Back</Translate>
                </Button>
                <Button
                  variant="primary"
                  className="btn-sena-primary"
                  id="save-entity"
                  data-cy="entityCreateSaveButton"
                  type="submit"
                  disabled={updating}
                >
                  <FontAwesomeIcon icon="save" />
                  <Translate contentKey="entity.action.save">Save</Translate>
                </Button>
              </div>
            </ValidatedForm>
          </EntityCard>
        </Col>
      </Row>
    </div>
  );
};

export default ApprenticeUpdate;
