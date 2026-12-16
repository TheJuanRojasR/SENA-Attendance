import './global-configuration.scss';

import React, { useEffect, useState } from 'react';
import { Button, Col, Form } from 'react-bootstrap';
import { type FieldError, useForm } from 'react-hook-form';
import { Translate, ValidatedInput } from 'react-jhipster';
import { toast } from 'react-toastify';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { EntityCard, PageHeader } from 'app/shared/components';

import { getConfigurations, partialUpdateEntity } from './global-configuration.reducer';

export const GlobalConfiguration = () => {
  const [isEditing, setIsEditing] = useState(false);
  const dispatch = useAppDispatch();

  const entity = useAppSelector(state => state.globalConfiguration.entity);
  const updating = useAppSelector(state => state.globalConfiguration.updating);
  const updateSuccess = useAppSelector(state => state.globalConfiguration.updateSuccess);

  const {
    handleSubmit,
    register,
    reset: resetForm,
    formState: { errors, touchedFields },
  } = useForm({ mode: 'onTouched', defaultValues: entity });

  useEffect(() => {
    dispatch(getConfigurations());
  }, []);

  useEffect(() => {
    if (entity) {
      resetForm(entity);
    }
  }, [entity, resetForm]);

  useEffect(() => {
    if (updateSuccess) {
      toast.success('Configuración actualizada correctamente');
      setIsEditing(false);
    }
  }, [updateSuccess]);

  const handleValidSubmit = values => {
    dispatch(partialUpdateEntity(values));
  };
  const handleEditClick = () => setIsEditing(true);
  const handleCancelClick = () => {
    if (entity) {
      resetForm(entity);
    }
    setIsEditing(false);
  };

  const dayRangeValidation = (label: string) => ({
    required: { value: true, message: `${label} es obligatorio` },
    valueAsNumber: true,
    min: { value: 1, message: `${label} debe ser mayor o igual a 1` },
    max: { value: 30, message: `${label} no puede ser mayor a 30` },
    validate: (v: number) => Number.isInteger(v) || `${label} debe ser un número entero`,
  });

  const thresholdValidation = (label: string) => ({
    required: { value: true, message: `${label} es obligatorio` },
    valueAsNumber: true,
    min: { value: 1, message: `${label} debe ser mayor o igual a 1` },
    validate: (v: number) => Number.isInteger(v) || `${label} debe ser un número entero`,
  });

  return (
    <div>
      <PageHeader
        section="CONFIGURACIÓN"
        headingId="global-configuration-heading"
        headingDataCy="GlobalConfigurationHeading"
        title={<Translate contentKey="senaAttendanceApp.globalConfiguration.home.title">Global Configurations</Translate>}
        description="Gestiona los parámetros y umbrales operativos del sistema de control de asistencia institucional."
      />

      <EntityCard className="top-border-card">
        <Form className="d-flex flex-column" onSubmit={handleSubmit(handleValidSubmit)}>
          <Col md="12">
            <h6 className="formTitles">Tiempos y Plazos de Justificación</h6>
            <p className="text-muted mb-0">Defina la vigencia legal y los tiempos hábiles para la radicación y respuesta institucional.</p>
          </Col>
          <Col md="12" className="formbody">
            <div>
              <p className="fw-semibold mb-1">Días para Justificar</p>
              <span className="text-muted small d-block mb-2">
                Días que tiene el aprendiz para presentar una justificación tras una inasistencia
              </span>
              <ValidatedInput
                name="studentJustificationDays"
                type="text"
                disabled={!isEditing}
                data-cy="studentJustificationDays"
                register={register}
                error={errors.studentJustificationDays as FieldError}
                isTouched={touchedFields.studentJustificationDays}
                validate={dayRangeValidation('Los días para justificar')}
              />
            </div>
            <div>
              <p className="fw-semibold mb-1">Días de Respuesta del Instructor</p>
              <span className="text-muted small d-block mb-2">
                Plazo máximo para que el instructor revise y valide o rechace la justificación
              </span>
              <ValidatedInput
                name="instructorResponseDays"
                type="text"
                disabled={!isEditing}
                data-cy="instructorResponseDays"
                register={register}
                error={errors.instructorResponseDays as FieldError}
                isTouched={touchedFields.instructorResponseDays}
                validate={dayRangeValidation('Los días de respuesta del instructor')}
              />
            </div>
          </Col>

          <Col md="12">
            <h6 className="formTitles">Umbrales y Alertas de Inasistencias</h6>
            <p className="text-muted mb-0">Cantidad de inasistencias continuas que disparan reporte preventivo y alerta.</p>
          </Col>
          <Col md="12" className="formbody">
            <div>
              <h6 className="fw-semibold mb-1">Umbral de fallas consecutivas</h6>
              <span className="text-muted small d-block mb-2">
                Cantidad de inasistencias continuas que disparan reporte preventivo y alerta
              </span>
              <ValidatedInput
                name="consecutiveAbsenceAlertThreshold"
                type="text"
                disabled={!isEditing}
                data-cy="consecutiveAbsenceAlertThreshold"
                register={register}
                error={errors.consecutiveAbsenceAlertThreshold as FieldError}
                isTouched={touchedFields.consecutiveAbsenceAlertThreshold}
                validate={thresholdValidation('El umbral de fallas consecutivas')}
              />
            </div>
            <div>
              <h6 className="fw-semibold mb-1">Umbral de fallas acumuladas</h6>
              <span className="text-muted small d-block mb-2">
                Número máximo de fallas acumuladas en el trimestre que alertan comité o condicionalidad
              </span>
              <ValidatedInput
                name="accumulatedAbsenceAlertThreshold"
                type="text"
                disabled={!isEditing}
                data-cy="accumulatedAbsenceAlertThreshold"
                register={register}
                error={errors.accumulatedAbsenceAlertThreshold as FieldError}
                isTouched={touchedFields.accumulatedAbsenceAlertThreshold}
                validate={thresholdValidation('El umbral de fallas acumuladas')}
              />
            </div>
          </Col>

          <div className="d-flex gap-2 mt-2">
            {isEditing ? (
              <>
                <Button className="btn-sena-primary" type="submit" disabled={updating} data-cy="submit">
                  Guardar
                </Button>
                <Button
                  variant="outline-secondary"
                  className="btn-sena-secondary"
                  type="button"
                  onClick={handleCancelClick}
                  data-cy="cancel"
                >
                  Cancelar
                </Button>
              </>
            ) : (
              <Button className="btn-sena-primary" type="button" onClick={handleEditClick} data-cy="edit">
                Editar
              </Button>
            )}
          </div>
        </Form>
      </EntityCard>
    </div>
  );
};

export default GlobalConfiguration;
