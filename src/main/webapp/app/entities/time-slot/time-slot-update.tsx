import React, { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { ValidatedField, ValidatedForm, translate } from 'react-jhipster';
import { Link, useNavigate, useParams } from 'react-router';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';

import { createEntity, getEntity, reset, partialUpdateEntity } from './time-slot.reducer';

export const TimeSlotUpdate = () => {
  const dispatch = useAppDispatch();

  const navigate = useNavigate();

  const { id } = useParams<'id'>();
  const isNew = id === undefined;

  const timeSlotEntity = useAppSelector(state => state.timeSlot.entity);
  const loading = useAppSelector(state => state.timeSlot.loading);
  const updating = useAppSelector(state => state.timeSlot.updating);
  const updateSuccess = useAppSelector(state => state.timeSlot.updateSuccess);

  // UC020-E2: la hora inicio y la hora fin no pueden ser iguales (sí se permite que la hora fin
  // sea menor, para jornadas que cruzan la medianoche). Se registra localmente para validar
  // endTime en cliente, en espejo del chequeo que ya hace el backend.
  const [startTime, setStartTime] = useState(timeSlotEntity?.startTime ?? '');

  useEffect(() => {
    setStartTime(timeSlotEntity?.startTime ?? '');
  }, [timeSlotEntity]);

  const handleClose = () => {
    navigate('/time-slot');
  };

  useEffect(() => {
    if (isNew) {
      dispatch(reset());
    } else {
      dispatch(getEntity(id));
    }
  }, []);

  useEffect(() => {
    if (updateSuccess) {
      handleClose();
    }
  }, [updateSuccess]);

  const saveEntity = values => {
    const entity = {
      ...timeSlotEntity,
      ...values,
    };

    if (isNew) {
      dispatch(createEntity(entity));
    } else {
      dispatch(partialUpdateEntity(entity));
    }
  };

  const defaultValues = () =>
    isNew
      ? {}
      : {
          ...timeSlotEntity,
        };

  return (
    <div>
      <div className="entity-page-header">
        <div>
          <div className="breadcrumb-text">
            INICIO <span className="separator">/</span> JORNADAS <span className="separator">/</span>{' '}
            <span className="current">{isNew ? 'CREAR NUEVA' : 'EDITAR'}</span>
          </div>
          <h2 id="time-slot-heading" data-cy="TimeSlotCreateUpdateHeading" className="page-title">
            {isNew ? 'Crear Nueva Jornada' : 'Editar Jornada'}
          </h2>
          <p className="page-description">
            {isNew
              ? 'Complete el siguiente formulario para registrar una nueva jornada formativa en el centro. Asegúrese de especificar correctamente los horarios de inicio y finalización.'
              : 'Actualice los datos y franja horaria de la jornada formativa en el centro formativo.'}
          </p>
        </div>
      </div>

      <div className="entity-card">
        {loading ? (
          <p>Loading...</p>
        ) : (
          <ValidatedForm defaultValues={defaultValues()} onSubmit={saveEntity}>
            <h5 className="form-section-heading mb-4 pb-2 border-bottom">Información de la Jornada</h5>

            <ValidatedField
              label="Nombre de la Jornada *"
              id="time-slot-name"
              name="name"
              data-cy="name"
              type="text"
              placeholder="Ej. Jornada Diurna Especial, Jornada Tarde..."
              validate={{
                required: { value: true, message: translate('entity.validation.required') },
                maxLength: { value: 50, message: translate('entity.validation.maxlength', { max: 50 }) },
              }}
            />
            <small className="form-text text-muted form-helper-note">Ingrese el nombre identificador para la jornada institucional.</small>

            <ValidatedField
              label="Hora Inicio *"
              id="time-slot-startTime"
              name="startTime"
              data-cy="startTime"
              type="time"
              placeholder="HH:mm"
              onChange={e => setStartTime(e.target.value)}
              validate={{
                required: { value: true, message: translate('entity.validation.required') },
              }}
            />
            <small className="form-text text-muted form-helper-note">Hora de inicio de la jornada formativa.</small>
            <ValidatedField
              label="Hora Fin *"
              id="time-slot-endTime"
              name="endTime"
              data-cy="endTime"
              type="time"
              placeholder="HH:mm"
              validate={{
                required: { value: true, message: translate('entity.validation.required') },
                validate: v => v !== startTime || translate('error.timeSlotSameTime'),
              }}
            />
            <small className="form-text text-muted form-helper-note">Hora de finalización habitual.</small>

            {!isNew && (
              <ValidatedField label="Estado (Activo)" id="time-slot-isActive" name="isActive" data-cy="isActive" check type="checkbox" />
            )}

            <div className="d-flex justify-content-end mt-4 gap-2">
              <Button
                as={Link as any}
                id="cancel-save"
                data-cy="entityCreateCancelButton"
                to="/time-slot"
                replace
                variant="outline-secondary"
                className="btn-sena-secondary"
              >
                Cancelar
              </Button>
              <Button id="save-entity" data-cy="entityCreateSaveButton" type="submit" disabled={updating} className="btn-sena-primary">
                <FontAwesomeIcon icon="save" className="me-2" />
                {isNew ? 'Crear Jornada' : 'Guardar Cambios'}
              </Button>
            </div>
          </ValidatedForm>
        )}
      </div>
    </div>
  );
};

export default TimeSlotUpdate;
