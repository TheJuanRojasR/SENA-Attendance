package com.mycompany.senaattendance.service.impl;

import com.mycompany.senaattendance.domain.ClassSchedule;
import com.mycompany.senaattendance.domain.ClassSection;
import com.mycompany.senaattendance.domain.Trimester;
import com.mycompany.senaattendance.domain.enumeration.StateTrimester;
import com.mycompany.senaattendance.repository.AttendanceRepository;
import com.mycompany.senaattendance.repository.ClassScheduleRepository;
import com.mycompany.senaattendance.repository.TrimesterRepository;
import com.mycompany.senaattendance.security.SecurityUtils;
import com.mycompany.senaattendance.service.TrimesterService;
import com.mycompany.senaattendance.service.dto.TrimesterDTO;
import com.mycompany.senaattendance.service.mapper.TrimesterMapper;
import com.mycompany.senaattendance.web.rest.errors.BadRequestAlertException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterAttendanceStartDateException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterDatesOrderException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterDatesOverlapException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterEndDateInPastException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterNotEditableException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterStartDateLockedException;
import com.mycompany.senaattendance.web.rest.errors.TrimesterStartDateMustBeFutureException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.bson.types.ObjectId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Service Implementation for managing {@link com.mycompany.senaattendance.domain.Trimester}.
 */
@Service
public class TrimesterServiceImpl implements TrimesterService {

    private static final Logger LOG = LoggerFactory.getLogger(TrimesterServiceImpl.class);

    private static final String ENTITY_NAME = "trimester";

    private final TrimesterRepository trimesterRepository;

    private final TrimesterMapper trimesterMapper;

    private final Clock clock;

    private final ClassScheduleRepository classScheduleRepository;

    private final AttendanceRepository attendanceRepository;

    public TrimesterServiceImpl(
        TrimesterRepository trimesterRepository,
        TrimesterMapper trimesterMapper,
        Clock clock,
        ClassScheduleRepository classScheduleRepository,
        AttendanceRepository attendanceRepository
    ) {
        this.trimesterRepository = trimesterRepository;
        this.trimesterMapper = trimesterMapper;
        this.clock = clock;
        this.classScheduleRepository = classScheduleRepository;
        this.attendanceRepository = attendanceRepository;
    }

    @Override
    public TrimesterDTO save(TrimesterDTO trimesterDTO) {
        LOG.debug("Request to save Trimester : {}", trimesterDTO);
        Trimester trimester = trimesterMapper.toEntity(trimesterDTO);
        LocalDate today = LocalDate.now(clock);

        validateCreationDatesAndOverlap(trimester, today);
        trimester.setStatus(classifyState(today, trimester.getStartDate(), trimester.getEndDate()));

        trimester.setCreatedDate(Instant.now());
        Optional<String> currentUserLogin = SecurityUtils.getCurrentUserLogin();
        if (currentUserLogin.isPresent()) {
            trimester.setCreatedBy(currentUserLogin.get());
        }

        trimester = trimesterRepository.save(trimester);
        return trimesterMapper.toDto(trimester);
    }

    @Override
    public TrimesterDTO update(TrimesterDTO trimesterDTO) {
        LOG.debug("Request to update Trimester : {}", trimesterDTO);
        Trimester trimester = trimesterMapper.toEntity(trimesterDTO);
        LocalDate today = LocalDate.now(clock);

        Optional<Trimester> optionalTrimester = trimesterRepository.findById(trimester.getId());
        if (optionalTrimester.isPresent()) {
            Trimester existingTrimester = optionalTrimester.get();
            validateEditOfExistingTrimester(existingTrimester, trimester.getStartDate(), trimester.getEndDate(), today);
            trimester.setCreatedBy(existingTrimester.getCreatedBy());
            trimester.setCreatedDate(existingTrimester.getCreatedDate());
        } else {
            trimester.setCreatedDate(Instant.now());
            Optional<String> currentUserLogin = SecurityUtils.getCurrentUserLogin();
            if (currentUserLogin.isPresent()) {
                trimester.setCreatedBy(currentUserLogin.get());
            }
        }

        validateDatesAndOverlapExcludingSelf(trimester);
        trimester.setStatus(classifyState(today, trimester.getStartDate(), trimester.getEndDate()));

        trimester = trimesterRepository.save(trimester);
        return trimesterMapper.toDto(trimester);
    }

    @Override
    public Optional<TrimesterDTO> partialUpdate(TrimesterDTO trimesterDTO) {
        LOG.debug("Request to partially update Trimester : {}", trimesterDTO);

        trimesterDTO.setStatus(null);
        sanitizeBlankPatchFields(trimesterDTO);
        if (trimesterDTO.getName() != null && trimesterDTO.getName().trim().length() > 30) {
            throw new BadRequestAlertException("El nombre no puede superar 30 caracteres", ENTITY_NAME, "validation");
        }
        boolean hasFields = hasPatchFields(trimesterDTO);

        return trimesterRepository
            .findById(trimesterDTO.getId())
            .map(existingTrimester -> {
                if (!hasFields) {
                    return existingTrimester;
                }
                LocalDate today = LocalDate.now(clock);
                boolean startChanged =
                    trimesterDTO.getStartDate() != null && !trimesterDTO.getStartDate().equals(existingTrimester.getStartDate());
                boolean endChanged = trimesterDTO.getEndDate() != null && !trimesterDTO.getEndDate().equals(existingTrimester.getEndDate());
                validateEditOfExistingTrimester(existingTrimester, trimesterDTO.getStartDate(), trimesterDTO.getEndDate(), today);
                trimesterMapper.partialUpdate(existingTrimester, trimesterDTO);
                validateDatesAndOverlapExcludingSelf(existingTrimester);
                if (startChanged || endChanged) {
                    existingTrimester.setStatus(classifyState(today, existingTrimester.getStartDate(), existingTrimester.getEndDate()));
                }
                return existingTrimester;
            })
            .map(existingTrimester -> hasFields ? trimesterRepository.save(existingTrimester) : existingTrimester)
            .map(trimesterMapper::toDto);
    }

    @Override
    public Page<TrimesterDTO> findAll(Pageable pageable) {
        LOG.debug("Request to get all Trimesters");
        return trimesterRepository.findAll(pageable).map(trimesterMapper::toDto);
    }

    @Override
    public Page<TrimesterDTO> search(String searchTerm, StateTrimester status, Pageable pageable) {
        return search(searchTerm, status, null, null, pageable);
    }

    @Override
    public Page<TrimesterDTO> search(String searchTerm, StateTrimester status, LocalDate from, LocalDate to, Pageable pageable) {
        LOG.debug("Request to search Trimesters with term: {}, status: {}, from: {}, to: {}", searchTerm, status, from, to);
        return trimesterRepository.searchByCriteria(searchTerm, status, from, to, pageable).map(trimesterMapper::toDto);
    }

    @Override
    public Optional<TrimesterDTO> findOne(String id) {
        LOG.debug("Request to get Trimester : {}", id);
        return trimesterRepository.findById(id).map(trimesterMapper::toDto);
    }

    @Override
    public void delete(String id) {
        LOG.debug("Request to delete Trimester : {}", id);
        if (!classScheduleRepository.findByTrimesterId(id).isEmpty() || hasAttendance(id)) {
            throw new BadRequestAlertException(
                "No es posible eliminar el trimestre: tiene horarios o asistencias registradas",
                ENTITY_NAME,
                "trimesterInUse"
            );
        }
        trimesterRepository.deleteById(id);
    }

    /**
     * Applies the state-dependent edit rules of a trimester that already exists, shared by
     * {@code PUT} and {@code PATCH}:
     * <ul>
     *     <li>a CERRADO trimester cannot be edited at all;</li>
     *     <li>an ACTIVO trimester has a frozen start date and an end date not before today;</li>
     *     <li>a FUTURO trimester requires a still-future start date;</li>
     *     <li>changing the start date is blocked once attendance exists.</li>
     * </ul>
     *
     * @param existing the persisted trimester.
     * @param newStart the requested start date, or {@code null} when not provided.
     * @param newEnd the requested end date, or {@code null} when not provided.
     * @param today the reference day.
     */
    private void validateEditOfExistingTrimester(Trimester existing, LocalDate newStart, LocalDate newEnd, LocalDate today) {
        StateTrimester state = classifyState(today, existing.getStartDate(), existing.getEndDate());
        if (state == StateTrimester.CERRADO) {
            throw new TrimesterNotEditableException();
        }
        boolean startChanged = newStart != null && !newStart.equals(existing.getStartDate());
        boolean endChanged = newEnd != null && !newEnd.equals(existing.getEndDate());
        if (state == StateTrimester.ACTIVO) {
            if (startChanged) {
                throw new TrimesterStartDateLockedException();
            }
            if (endChanged && newEnd.isBefore(today)) {
                throw new TrimesterEndDateInPastException();
            }
        } else if (state == StateTrimester.FUTURO) {
            if (startChanged && !newStart.isAfter(today)) {
                throw new TrimesterStartDateMustBeFutureException();
            }
        }
        if (startChanged && hasAttendance(existing.getId())) {
            throw new TrimesterAttendanceStartDateException();
        }
    }

    /**
     * Validates the creation rules of UC-014 for a new trimester, throwing a
     * {@code BadRequestAlertException} subclass on failure. The checks run in this order:
     * date order, end date not in the past, start date from today onward, and no overlap.
     *
     * @param trimester the trimester to validate.
     * @param today the reference day.
     * @throws TrimesterDatesOrderException if {@code startDate >= endDate}.
     * @throws TrimesterEndDateInPastException if {@code endDate < today}.
     * @throws BadRequestAlertException with key {@code startdateinpast} if {@code startDate < today}.
     * @throws TrimesterDatesOverlapException if the range overlaps an existing trimester.
     */
    private void validateCreationDatesAndOverlap(Trimester trimester, LocalDate today) {
        LocalDate start = trimester.getStartDate();
        LocalDate end = trimester.getEndDate();
        if (!start.isBefore(end)) {
            throw new TrimesterDatesOrderException();
        }
        if (end.isBefore(today)) {
            throw new TrimesterEndDateInPastException();
        }
        if (start.isBefore(today)) {
            throw new BadRequestAlertException("La fecha de inicio no puede ser anterior a hoy", ENTITY_NAME, "startdateinpast");
        }
        List<Trimester> overlapping = trimesterRepository.findAllOverlapping(start, end);
        if (!overlapping.isEmpty()) {
            throw new TrimesterDatesOverlapException(overlapping.get(0).getName());
        }
    }

    /**
     * Daily job that keeps each trimester's {@code status} in sync with today versus its
     * {@code [startDate, endDate]} range. Only trimesters whose computed status differs
     * from the persisted status are rewritten; each loaded entity is saved as-is so its
     * {@code createdBy}/{@code createdDate} audit fields are preserved and the auditing
     * listener fills {@code lastModifiedDate}.
     */
    @Override
    @Scheduled(cron = "0 0 1 * * ?")
    public void syncStatuses() {
        LocalDate today = LocalDate.now(clock);
        trimesterRepository.findAll().forEach(trimester -> {
            StateTrimester computed = classifyState(today, trimester.getStartDate(), trimester.getEndDate());
            if (trimester.getStatus() == null || trimester.getStatus() != computed) {
                trimester.setStatus(computed);
                trimesterRepository.save(trimester);
            }
        });
    }

    /**
     * Classifies a trimester by its date range against the current day, ignoring the persisted
     * {@code status}. Exposes the private {@code classifyState} rule so other services can apply
     * the same state computation without duplicating it.
     *
     * @param trimester the trimester to classify.
     * @return the academic state derived from today versus the date range.
     */
    @Override
    public StateTrimester classify(Trimester trimester) {
        return classifyState(LocalDate.now(clock), trimester.getStartDate(), trimester.getEndDate());
    }

    /**
     * Classifies a trimester as {@code CERRADO} ({@code end < today}), {@code ACTIVO}
     * ({@code today ∈ [start, end]}) or {@code FUTURO} ({@code start > today}).
     *
     * @param today the reference day.
     * @param start the trimester start date (inclusive).
     * @param end the trimester end date (inclusive).
     * @return the academic state.
     */
    private StateTrimester classifyState(LocalDate today, LocalDate start, LocalDate end) {
        if (end.isBefore(today)) {
            return StateTrimester.CERRADO;
        }
        if (start.isAfter(today)) {
            return StateTrimester.FUTURO;
        }
        return StateTrimester.ACTIVO;
    }

    /**
     * Blank and whitespace-only names are treated as omitted for trimester PATCH requests,
     * matching {@code ProgramServiceImpl}.
     *
     * @param trimesterDTO the incoming partial update.
     */
    private void sanitizeBlankPatchFields(TrimesterDTO trimesterDTO) {
        if (trimesterDTO.getName() != null && trimesterDTO.getName().isBlank()) {
            trimesterDTO.setName(null);
        }
    }

    /**
     * @param trimesterDTO the incoming partial update.
     * @return whether the DTO carries at least one editable field to apply.
     */
    private boolean hasPatchFields(TrimesterDTO trimesterDTO) {
        return (trimesterDTO.getName() != null || trimesterDTO.getStartDate() != null || trimesterDTO.getEndDate() != null);
    }

    /**
     * Detects whether the trimester has attendance records. The relationship is a multi-hop
     * chain: schedules reference the trimester, schedules reference a {@code classSection},
     * and attendance records reference that {@code classSection}. Only non-null class sections
     * are considered, so a schedule without a section cannot create a false positive.
     * <p>
     * The class section ids are matched as {@code ObjectId}s because MongoDB persists
     * auto-generated {@code @Id} values (and the {@code $id} of a {@code @DBRef}) as
     * {@code ObjectId}; a string comparison would never match them.
     *
     * @param trimesterId the trimester id.
     * @return {@code true} when at least one attendance record exists in the trimester's class sections.
     */
    private boolean hasAttendance(String trimesterId) {
        List<ObjectId> classSectionIds = classScheduleRepository
            .findByTrimesterId(trimesterId)
            .stream()
            .map(ClassSchedule::getClassSection)
            .filter(Objects::nonNull)
            .map(ClassSection::getId)
            .filter(TrimesterServiceImpl::isObjectId)
            .map(ObjectId::new)
            .distinct()
            .toList();
        return !classSectionIds.isEmpty() && attendanceRepository.countByClassSection_IdIn(classSectionIds) > 0;
    }

    /**
     * @param id the candidate id string.
     * @return whether the string is a valid 24-hex {@code ObjectId} string.
     */
    private static boolean isObjectId(String id) {
        return id != null && ObjectId.isValid(id);
    }

    /**
     * Validates the date order (E2) and the no-overlap rule (E1, excluding the edited
     * trimester itself) for a trimester being partially updated, throwing a
     * {@code BadRequestAlertException} subclass on failure. Date order is checked first so a
     * malformed range fails before any repository query.
     *
     * @param trimester the trimester to validate.
     * @throws TrimesterDatesOrderException if {@code startDate >= endDate}.
     * @throws TrimesterDatesOverlapException if the range overlaps another trimester.
     */
    private void validateDatesAndOverlapExcludingSelf(Trimester trimester) {
        LocalDate start = trimester.getStartDate();
        LocalDate end = trimester.getEndDate();
        if (!start.isBefore(end)) {
            throw new TrimesterDatesOrderException();
        }
        List<Trimester> overlapping = trimesterRepository.findAllOverlappingExcluding(start, end, trimester.getId());
        if (!overlapping.isEmpty()) {
            throw new TrimesterDatesOverlapException(overlapping.get(0).getName());
        }
    }
}
