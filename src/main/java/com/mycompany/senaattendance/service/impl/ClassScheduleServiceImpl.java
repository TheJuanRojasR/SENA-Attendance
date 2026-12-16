package com.mycompany.senaattendance.service.impl;

import com.mycompany.senaattendance.domain.ClassSchedule;
import com.mycompany.senaattendance.domain.ClassSection;
import com.mycompany.senaattendance.domain.Grade;
import com.mycompany.senaattendance.domain.TimeSlot;
import com.mycompany.senaattendance.domain.Trimester;
import com.mycompany.senaattendance.domain.enumeration.StateTrimester;
import com.mycompany.senaattendance.repository.ClassScheduleRepository;
import com.mycompany.senaattendance.repository.ClassSectionRepository;
import com.mycompany.senaattendance.repository.GradeRepository;
import com.mycompany.senaattendance.repository.TrimesterRepository;
import com.mycompany.senaattendance.security.AuthoritiesConstants;
import com.mycompany.senaattendance.security.SecurityUtils;
import com.mycompany.senaattendance.service.ClassScheduleService;
import com.mycompany.senaattendance.service.TrimesterService;
import com.mycompany.senaattendance.service.dto.ClassScheduleDTO;
import com.mycompany.senaattendance.service.mapper.ClassScheduleMapper;
import com.mycompany.senaattendance.web.rest.errors.BadRequestAlertException;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import org.bson.types.ObjectId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

/**
 * Service Implementation for managing {@link com.mycompany.senaattendance.domain.ClassSchedule}.
 */
@Service
public class ClassScheduleServiceImpl implements ClassScheduleService {

    private static final Logger LOG = LoggerFactory.getLogger(ClassScheduleServiceImpl.class);

    private static final String ENTITY_NAME = "classSchedule";

    private final ClassScheduleRepository classScheduleRepository;

    private final ClassScheduleMapper classScheduleMapper;

    private final ClassSectionRepository classSectionRepository;

    private final GradeRepository gradeRepository;

    private final TrimesterRepository trimesterRepository;

    private final TrimesterService trimesterService;

    private final CurrentUserContext currentUserContext;

    public ClassScheduleServiceImpl(
        ClassScheduleRepository classScheduleRepository,
        ClassScheduleMapper classScheduleMapper,
        ClassSectionRepository classSectionRepository,
        GradeRepository gradeRepository,
        TrimesterRepository trimesterRepository,
        TrimesterService trimesterService,
        CurrentUserContext currentUserContext
    ) {
        this.classScheduleRepository = classScheduleRepository;
        this.classScheduleMapper = classScheduleMapper;
        this.classSectionRepository = classSectionRepository;
        this.gradeRepository = gradeRepository;
        this.trimesterRepository = trimesterRepository;
        this.trimesterService = trimesterService;
        this.currentUserContext = currentUserContext;
    }

    @Override
    public ClassScheduleDTO save(ClassScheduleDTO classScheduleDTO) {
        LOG.debug("Request to save ClassSchedule : {}", classScheduleDTO);
        ClassSchedule classSchedule = classScheduleMapper.toEntity(classScheduleDTO);

        validateTrimesterIsNotClosed(classSchedule.getTrimester());
        validateSchedule(classSchedule, null);

        classSchedule.setCreatedDate(Instant.now());
        Optional<String> currentUserLogin = SecurityUtils.getCurrentUserLogin();
        if (currentUserLogin.isPresent()) {
            classSchedule.setCreatedBy(currentUserLogin.get());
        }

        classSchedule = classScheduleRepository.save(classSchedule);
        return classScheduleMapper.toDto(classSchedule);
    }

    @Override
    public ClassScheduleDTO update(ClassScheduleDTO classScheduleDTO) {
        LOG.debug("Request to update ClassSchedule : {}", classScheduleDTO);
        ClassSchedule classSchedule = classScheduleMapper.toEntity(classScheduleDTO);

        Optional<ClassSchedule> optionalClassSchedule = classScheduleRepository.findById(classSchedule.getId());
        optionalClassSchedule.ifPresent(existingClassSchedule -> validateTrimesterIsNotClosed(existingClassSchedule.getTrimester()));
        validateTrimesterIsNotClosed(classSchedule.getTrimester());
        validateSchedule(classSchedule, classSchedule.getId());

        if (optionalClassSchedule.isPresent()) {
            ClassSchedule existingClassSchedule = optionalClassSchedule.get();
            classSchedule.setCreatedBy(existingClassSchedule.getCreatedBy());
            classSchedule.setCreatedDate(existingClassSchedule.getCreatedDate());
        } else {
            classSchedule.setCreatedDate(Instant.now());
            Optional<String> currentUserLogin = SecurityUtils.getCurrentUserLogin();
            if (currentUserLogin.isPresent()) {
                classSchedule.setCreatedBy(currentUserLogin.get());
            }
        }

        classSchedule = classScheduleRepository.save(classSchedule);
        return classScheduleMapper.toDto(classSchedule);
    }

    @Override
    public Optional<ClassScheduleDTO> partialUpdate(ClassScheduleDTO classScheduleDTO) {
        LOG.debug("Request to partially update ClassSchedule : {}", classScheduleDTO);

        return classScheduleRepository
            .findById(classScheduleDTO.getId())
            .map(existingClassSchedule -> {
                classScheduleMapper.partialUpdate(existingClassSchedule, classScheduleDTO);
                validateTrimesterIsNotClosed(existingClassSchedule.getTrimester());
                validateSchedule(existingClassSchedule, existingClassSchedule.getId());

                return existingClassSchedule;
            })
            .map(classScheduleRepository::save)
            .map(classScheduleMapper::toDto);
    }

    @Override
    public Page<ClassScheduleDTO> findAll(Pageable pageable) {
        LOG.debug("Request to get all ClassSchedules");
        return classScheduleRepository.findAll(pageable).map(classScheduleMapper::toDto);
    }

    public Page<ClassScheduleDTO> findAllWithEagerRelationships(Pageable pageable) {
        return classScheduleRepository.findAllWithEagerRelationships(pageable).map(classScheduleMapper::toDto);
    }

    @Override
    public Page<ClassScheduleDTO> findAllForCurrentUser(Pageable pageable) {
        LOG.debug("Request to get the class schedules the current user can read");
        return findPageForCurrentUser(pageable, false).map(classScheduleMapper::toDto);
    }

    @Override
    public Page<ClassScheduleDTO> findAllWithEagerRelationshipsForCurrentUser(Pageable pageable) {
        LOG.debug("Request to get the class schedules the current user can read with eager relationships");
        return findPageForCurrentUser(pageable, true).map(classScheduleMapper::toDto);
    }

    @Override
    public Optional<ClassScheduleDTO> findOne(String id) {
        LOG.debug("Request to get ClassSchedule : {}", id);
        return classScheduleRepository.findOneWithEagerRelationships(id).map(classScheduleMapper::toDto);
    }

    @Override
    public Optional<ClassScheduleDTO> findOneForCurrentUser(String id) {
        LOG.debug("Request to get ClassSchedule : {}", id);
        return classScheduleRepository
            .findOneWithEagerRelationships(id)
            .filter(this::isReadableByCurrentUser)
            .map(classScheduleMapper::toDto);
    }

    /**
     * Resolves the page of schedules the current user can read. An administrator reads every
     * schedule; an instructor reads only the schedules of the class sections assigned to them.
     *
     * @param pageable the pagination information.
     * @param eagerRelationships whether to load the related entities eagerly.
     * @return the page of readable schedules.
     */
    private Page<ClassSchedule> findPageForCurrentUser(Pageable pageable, boolean eagerRelationships) {
        if (isCurrentUserAdmin()) {
            return eagerRelationships
                ? classScheduleRepository.findAllWithEagerRelationships(pageable)
                : classScheduleRepository.findAll(pageable);
        }

        List<ObjectId> classSectionScope = currentInstructorClassSectionIds();
        if (classSectionScope.isEmpty()) {
            return Page.empty(pageable);
        }
        return classScheduleRepository.findByClassSectionIdIn(classSectionScope, pageable);
    }

    /**
     * @return whether the current user is an administrator, who reads every schedule.
     */
    private static boolean isCurrentUserAdmin() {
        return SecurityUtils.hasCurrentUserThisAuthority(AuthoritiesConstants.ADMIN);
    }

    /**
     * Resolves whether the current user can read the schedule: an administrator reads every
     * schedule, and an instructor only the schedules of the class sections assigned to them.
     *
     * @param classSchedule the schedule to read.
     * @return whether the schedule is inside the readable scope of the current user.
     */
    private boolean isReadableByCurrentUser(ClassSchedule classSchedule) {
        if (isCurrentUserAdmin()) {
            return true;
        }

        ClassSection classSection = classSchedule.getClassSection();
        if (classSection == null || classSection.getInstructor() == null) {
            return false;
        }
        String currentProfileId = currentUserContext.profileId();
        return currentProfileId != null && currentProfileId.equals(classSection.getInstructor().getId());
    }

    /**
     * Resolves the class sections assigned to the current instructor. A user without a resolvable
     * profile or without assigned class sections reads no schedule.
     *
     * @return the ObjectId values of the assigned class sections, possibly empty.
     */
    private List<ObjectId> currentInstructorClassSectionIds() {
        String currentProfileId = currentUserContext.profileId();
        if (currentProfileId == null) {
            return List.of();
        }
        return classSectionRepository
            .findByInstructorId(currentProfileId)
            .stream()
            .map(ClassSection::getId)
            .filter(ClassScheduleServiceImpl::isObjectId)
            .map(ObjectId::new)
            .toList();
    }

    /**
     * @param id the candidate id.
     * @return whether the id is a 24-hex string convertible into an {@code ObjectId}.
     */
    private static boolean isObjectId(String id) {
        return id != null && id.length() == 24 && ObjectId.isValid(id);
    }

    @Override
    public void delete(String id) {
        LOG.debug("Request to delete ClassSchedule : {}", id);
        classScheduleRepository.findById(id).ifPresent(classSchedule -> {
            validateTrimesterIsNotClosed(classSchedule.getTrimester());
            validateGradeIsOperable(resolveGrade(resolveClassSection(classSchedule)));
        });
        classScheduleRepository.deleteById(id);
    }

    /**
     * Rejects any write on a schedule of a closed trimester (E6). The trimester is classified by
     * its dates against the current day instead of its persisted {@code status}, because the daily
     * sync job leaves a window of up to 24 hours after the trimester ends. The trimester is
     * resolved by id because the payload may only carry a reference; when the reference or the
     * trimester cannot be resolved, the check is skipped so the other validations report their own
     * error.
     *
     * @param trimester the trimester referenced by the schedule being written.
     * @throws BadRequestAlertException when the trimester exists and is CERRADO.
     */
    private void validateTrimesterIsNotClosed(Trimester trimester) {
        if (trimester == null || trimester.getId() == null) {
            return;
        }
        Trimester persistedTrimester = trimesterRepository.findById(trimester.getId()).orElse(null);
        if (persistedTrimester == null) {
            return;
        }
        if (trimesterService.classify(persistedTrimester) == StateTrimester.CERRADO) {
            String trimesterLabel =
                persistedTrimester.getName() != null && !persistedTrimester.getName().isBlank()
                    ? "el trimestre " + persistedTrimester.getName()
                    : "el trimestre";
            String msg = "No se pueden modificar los horarios: " + trimesterLabel + " ya fue cerrado";
            throw new BadRequestAlertException(msg, msg, ENTITY_NAME, "trimesterClosed");
        }
    }

    /**
     * Validates the UC015 rules that apply to every class schedule write: the session must start
     * and end on the same day, its ficha must be operable (PENDIENTE or ACTIVA), it must fall
     * inside the jornada (time slot) of its ficha, and it must not overlap another schedule of the
     * same ficha in the same trimester and weekday.
     *
     * @param classSchedule the schedule about to be persisted.
     * @param excludeId the id to exclude from the overlap check, or {@code null} on create.
     * @throws BadRequestAlertException when any of the rules is violated.
     */
    private void validateSchedule(ClassSchedule classSchedule, String excludeId) {
        validateSameDaySession(classSchedule);
        ClassSection classSection = resolveClassSection(classSchedule);
        Grade grade = resolveGrade(classSection);
        validateGradeIsOperable(grade);
        validateWithinJornada(classSchedule, grade != null ? grade.getTimeSlot() : null);
        validateNoOverlap(classSchedule, classSection, excludeId);
    }

    /**
     * Rejects a session whose end time is not later than its start time. Such a range either has
     * zero length or crosses midnight, and the schedule only models a single day.
     *
     * @param classSchedule the schedule whose times are validated.
     * @throws BadRequestAlertException if both times are set and the end is not after the start.
     */
    private void validateSameDaySession(ClassSchedule classSchedule) {
        if (classSchedule.getStartTime() == null || classSchedule.getEndTime() == null) {
            return;
        }
        if (!classSchedule.getStartTime().isBefore(classSchedule.getEndTime())) {
            throw new BadRequestAlertException("La sesión debe iniciar y terminar el mismo día", ENTITY_NAME, "scheduleCrossesMidnight");
        }
    }

    /**
     * Loads the class section referenced by the schedule, which is the entry point of the ficha
     * chain ({@code classSection -> grade -> timeSlot}). Returns {@code null} when the reference
     * or the target document cannot be resolved, so the rules that depend on the ficha are skipped.
     *
     * @param classSchedule the schedule whose class section is resolved.
     * @return the persisted class section, or {@code null} if it cannot be resolved.
     */
    private ClassSection resolveClassSection(ClassSchedule classSchedule) {
        if (classSchedule.getClassSection() == null || classSchedule.getClassSection().getId() == null) {
            return null;
        }
        return classSectionRepository.findOneWithEagerRelationships(classSchedule.getClassSection().getId()).orElse(null);
    }

    /**
     * Resolves the ficha (including its eager time slot) of the given class section.
     *
     * @param classSection the class section whose ficha is resolved.
     * @return the persisted ficha, or {@code null} if the chain cannot be resolved.
     */
    private Grade resolveGrade(ClassSection classSection) {
        if (classSection == null || classSection.getGrade() == null || classSection.getGrade().getId() == null) {
            return null;
        }
        return gradeRepository.findOneWithEagerRelationships(classSection.getGrade().getId()).orElse(null);
    }

    /**
     * Rejects schedule writes on fichas that are not operable (APLAZADA, CANCELADA or FINALIZADA).
     *
     * @param grade the resolved ficha, possibly {@code null}.
     */
    private void validateGradeIsOperable(Grade grade) {
        if (grade == null || grade.getState() == null) {
            return;
        }
        if (!grade.getState().isOperable()) {
            String msg = "No se pueden gestionar horarios en una ficha " + grade.getState().name();
            throw new BadRequestAlertException(msg, msg, ENTITY_NAME, "gradeNotOperable");
        }
    }

    /**
     * Validates that the single-day session falls inside the jornada of its ficha. When the
     * jornada crosses midnight ({@code endTime < startTime}, e.g. 22:00–06:00), a same-day session
     * is valid if it fits completely in the night segment ({@code start >= jornada.start}) or
     * completely in the early-morning segment ({@code end <= jornada.end}).
     *
     * @param classSchedule the schedule whose times are validated.
     * @param jornada the time slot of the ficha, possibly {@code null}.
     * @throws BadRequestAlertException if the schedule falls outside the jornada.
     */
    private void validateWithinJornada(ClassSchedule classSchedule, TimeSlot jornada) {
        if (
            jornada == null ||
            jornada.getStartTime() == null ||
            jornada.getEndTime() == null ||
            classSchedule.getStartTime() == null ||
            classSchedule.getEndTime() == null
        ) {
            return;
        }
        LocalTime jStart = jornada.getStartTime();
        LocalTime jEnd = jornada.getEndTime();
        LocalTime sStart = classSchedule.getStartTime();
        LocalTime sEnd = classSchedule.getEndTime();

        boolean crossesMidnight = jEnd.isBefore(jStart);
        boolean withinJornada = crossesMidnight
            ? (!sStart.isBefore(jStart) || !sEnd.isAfter(jEnd))
            : (!sStart.isBefore(jStart) && !sEnd.isAfter(jEnd));

        if (!withinJornada) {
            String jornadaLabel =
                jornada.getName() != null && !jornada.getName().isBlank() ? "la jornada " + jornada.getName() : "la jornada";
            String msg = "El horario debe estar dentro de " + jornadaLabel + " de la ficha";
            throw new BadRequestAlertException(msg, msg, ENTITY_NAME, "scheduleOutOfTimeSlot");
        }
    }

    /**
     * Rejects a schedule that overlaps another schedule of the same ficha in the same trimester and
     * weekday. Both the schedule's own subject and every other subject of the ficha are considered,
     * because the group of apprentices cannot attend two sessions at once. Adjacent ranges where one
     * ends exactly when the other starts do not overlap.
     *
     * @param classSchedule the schedule being validated.
     * @param classSection the class section that resolves the ficha and its subjects.
     * @param excludeId the id to exclude from the check, or {@code null} on create.
     * @throws BadRequestAlertException if an overlapping schedule is found.
     */
    private void validateNoOverlap(ClassSchedule classSchedule, ClassSection classSection, String excludeId) {
        if (
            classSection == null ||
            classSection.getGrade() == null ||
            classSection.getGrade().getId() == null ||
            classSchedule.getTrimester() == null ||
            classSchedule.getTrimester().getId() == null ||
            classSchedule.getDayOfWeek() == null ||
            classSchedule.getStartTime() == null ||
            classSchedule.getEndTime() == null
        ) {
            return;
        }

        String trimesterId = classSchedule.getTrimester().getId();
        List<ClassSection> classSections = classSectionRepository.findByGradeId(classSection.getGrade().getId());
        for (ClassSection candidateSection : classSections) {
            List<ClassSchedule> sameSlotSchedules = classScheduleRepository.findByClassSectionIdAndTrimesterIdAndDayOfWeek(
                candidateSection.getId(),
                trimesterId,
                classSchedule.getDayOfWeek()
            );
            for (ClassSchedule other : sameSlotSchedules) {
                if (other.getId() != null && other.getId().equals(excludeId)) {
                    continue;
                }
                if (overlaps(classSchedule, other)) {
                    String subject =
                        candidateSection.getSubjectName() != null && !candidateSection.getSubjectName().isBlank()
                            ? candidateSection.getSubjectName()
                            : "otra materia";
                    String msg = String.format(
                        "El horario se solapa con %s: %s de %s a %s",
                        subject,
                        other.getDayOfWeek(),
                        other.getStartTime(),
                        other.getEndTime()
                    );
                    throw new BadRequestAlertException(msg, msg, ENTITY_NAME, "scheduleOverlap");
                }
            }
        }
    }

    /**
     * Returns whether two single-day ranges intersect. Ranges that only share a boundary
     * ({@code end == otherStart}) are not considered overlapping.
     *
     * @param classSchedule the candidate schedule.
     * @param other an existing schedule in the same trimester and weekday.
     * @return {@code true} if both ranges intersect.
     */
    private boolean overlaps(ClassSchedule classSchedule, ClassSchedule other) {
        return (classSchedule.getStartTime().isBefore(other.getEndTime()) && other.getStartTime().isBefore(classSchedule.getEndTime()));
    }
}
