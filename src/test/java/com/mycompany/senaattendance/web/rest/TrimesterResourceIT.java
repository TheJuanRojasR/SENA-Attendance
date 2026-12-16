package com.mycompany.senaattendance.web.rest;

import static com.mycompany.senaattendance.domain.TrimesterAsserts.*;
import static com.mycompany.senaattendance.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.senaattendance.IntegrationTest;
import com.mycompany.senaattendance.domain.Attendance;
import com.mycompany.senaattendance.domain.ClassSchedule;
import com.mycompany.senaattendance.domain.ClassSection;
import com.mycompany.senaattendance.domain.Trimester;
import com.mycompany.senaattendance.domain.enumeration.StateAttendance;
import com.mycompany.senaattendance.domain.enumeration.StateTrimester;
import com.mycompany.senaattendance.repository.AttendanceRepository;
import com.mycompany.senaattendance.repository.ClassScheduleRepository;
import com.mycompany.senaattendance.repository.ClassSectionRepository;
import com.mycompany.senaattendance.repository.TrimesterRepository;
import com.mycompany.senaattendance.security.AuthoritiesConstants;
import com.mycompany.senaattendance.service.dto.TrimesterDTO;
import com.mycompany.senaattendance.service.mapper.TrimesterMapper;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests for the {@link TrimesterResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser(authorities = AuthoritiesConstants.ADMIN)
class TrimesterResourceIT {

    private static final String DEFAULT_NAME = "AAAAAAAAAA";
    private static final String UPDATED_NAME = "BBBBBBBBBB";

    /**
     * FUTURE date ranges with a realistic ~3-month span (business rule E2: startDate must
     * be strictly before endDate, and edits are rejected while the trimester is CLOSED).
     */
    private static final LocalDate DEFAULT_START_DATE = LocalDate.now(ZoneId.systemDefault()).plusDays(15);
    private static final LocalDate UPDATED_START_DATE = LocalDate.now(ZoneId.systemDefault()).plusDays(20);

    private static final LocalDate DEFAULT_END_DATE = DEFAULT_START_DATE.plusDays(90);
    private static final LocalDate UPDATED_END_DATE = UPDATED_START_DATE.plusDays(90);

    private static final StateTrimester DEFAULT_STATUS = StateTrimester.FUTURO;
    private static final StateTrimester UPDATED_STATUS = StateTrimester.FUTURO;

    private static final String ENTITY_API_URL = "/api/trimesters";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    @Autowired
    private ObjectMapper om;

    @Autowired
    private TrimesterRepository trimesterRepository;

    @Autowired
    private TrimesterMapper trimesterMapper;

    @Autowired
    private ClassSectionRepository classSectionRepository;

    @Autowired
    private ClassScheduleRepository classScheduleRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private MockMvc restTrimesterMockMvc;

    private Trimester trimester;

    private Trimester insertedTrimester;

    private final List<Trimester> insertedTrimesters = new ArrayList<>();

    private final List<ClassSection> insertedClassSections = new ArrayList<>();

    private final List<ClassSchedule> insertedClassSchedules = new ArrayList<>();

    private final List<Attendance> insertedAttendances = new ArrayList<>();

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static Trimester createEntity() {
        return new Trimester().name(DEFAULT_NAME).startDate(DEFAULT_START_DATE).endDate(DEFAULT_END_DATE).status(DEFAULT_STATUS);
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static Trimester createUpdatedEntity() {
        return new Trimester().name(UPDATED_NAME).startDate(UPDATED_START_DATE).endDate(UPDATED_END_DATE).status(UPDATED_STATUS);
    }

    @BeforeEach
    void initTest() {
        trimester = createEntity();
    }

    @AfterEach
    void cleanup() {
        insertedTrimesters.forEach(trimesterRepository::delete);
        insertedTrimesters.clear();
        if (insertedTrimester != null) {
            trimesterRepository.delete(insertedTrimester);
            insertedTrimester = null;
        }
        insertedAttendances.forEach(attendanceRepository::delete);
        insertedAttendances.clear();
        insertedClassSchedules.forEach(classScheduleRepository::delete);
        insertedClassSchedules.clear();
        insertedClassSections.forEach(classSectionRepository::delete);
        insertedClassSections.clear();
    }

    @Test
    void createTrimester() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the Trimester
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);
        var returnedTrimesterDTO = om.readValue(
            restTrimesterMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );

        // Validate the Trimester in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        var returnedTrimester = trimesterMapper.toEntity(returnedTrimesterDTO);
        assertTrimesterUpdatableFieldsEquals(returnedTrimester, getPersistedTrimester(returnedTrimester));

        insertedTrimester = returnedTrimester;
    }

    @Test
    void createTrimesterWithExistingId() throws Exception {
        // Create the Trimester with an existing ID
        trimester.setId("existing_id");
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Trimester in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    void checkNameIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        trimester.setName(null);

        // Create the Trimester, which fails.
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    void checkStartDateIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        trimester.setStartDate(null);

        // Create the Trimester, which fails.
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    void checkEndDateIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        trimester.setEndDate(null);

        // Create the Trimester, which fails.
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterIgnoresClientStatusAndComputesFromDates() throws Exception {
        // status is a server-computed field: a client-supplied value must be overwritten
        // by the one derived from today versus the [startDate, endDate] range.
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(
            new Trimester().name("Futuro").startDate(today.plusDays(15)).endDate(today.plusDays(60)).status(StateTrimester.CERRADO)
        );

        var returnedTrimesterDTO = om.readValue(
            restTrimesterMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );

        assertThat(returnedTrimesterDTO.getStatus()).isEqualTo(StateTrimester.FUTURO);
        insertedTrimesters.add(trimesterMapper.toEntity(returnedTrimesterDTO));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterStartingTodaySucceedsAsActivo() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.of("America/Bogota"));
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(new Trimester().name("Hoy Activo").startDate(today).endDate(today.plusDays(45)));

        var returnedTrimesterDTO = om.readValue(
            restTrimesterMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );

        assertThat(returnedTrimesterDTO.getStatus()).isEqualTo(StateTrimester.ACTIVO);
        insertedTrimesters.add(trimesterMapper.toEntity(returnedTrimesterDTO));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterWithEqualDatesReturns400() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(new Trimester().name("Iguales").startDate(today).endDate(today));

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-order"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterWithReversedDatesReturns400() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(new Trimester().name("Invertidas").startDate(today.plusDays(10)).endDate(today));

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-order"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterWithOverlapReturns400() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester existing = new Trimester()
            .name("Existente")
            .startDate(today.plusDays(10))
            .endDate(today.plusDays(40))
            .status(StateTrimester.FUTURO);
        insertedTrimesters.add(trimesterRepository.save(existing));

        // exact overlap: identical [startDate, endDate] range
        TrimesterDTO exact = trimesterMapper.toDto(
            new Trimester().name("Exacta").startDate(today.plusDays(10)).endDate(today.plusDays(40))
        );
        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(exact)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-overlap"))
            .andExpect(jsonPath("$.detail").value("Las fechas se solapan con el trimestre Existente"));

        // contained overlap: new range fully inside the existing range
        TrimesterDTO contained = trimesterMapper.toDto(
            new Trimester().name("Contenida").startDate(today.plusDays(15)).endDate(today.plusDays(20))
        );
        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(contained)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-overlap"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterAdjacentIsAllowed() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester existing = new Trimester()
            .name("Existente")
            .startDate(today.plusDays(10))
            .endDate(today.plusDays(40))
            .status(StateTrimester.FUTURO);
        insertedTrimesters.add(trimesterRepository.save(existing));

        // the new range starts the day after the existing range ends: a single-boundary touch,
        // which is NOT an overlap and must be accepted.
        TrimesterDTO adjacent = trimesterMapper.toDto(
            new Trimester().name("Adyacente").startDate(today.plusDays(41)).endDate(today.plusDays(70))
        );

        var returnedTrimesterDTO = om.readValue(
            restTrimesterMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(adjacent)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );

        assertThat(returnedTrimesterDTO.getId()).isNotNull();
        insertedTrimesters.add(trimesterMapper.toEntity(returnedTrimesterDTO));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterFutureStartIsFutureState() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(
            new Trimester().name("Futuro").startDate(today.plusDays(10)).endDate(today.plusDays(40))
        );

        var returnedTrimesterDTO = om.readValue(
            restTrimesterMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );

        assertThat(returnedTrimesterDTO.getStatus()).isEqualTo(StateTrimester.FUTURO);
        insertedTrimesters.add(trimesterMapper.toEntity(returnedTrimesterDTO));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void createTrimesterWithPastEndReturns400() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(
            new Trimester().name("Pasado").startDate(today.minusDays(40)).endDate(today.minusDays(10))
        );

        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-end-date-in-past"));
    }

    @Test
    void getAllTrimesters() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        // Get all the trimesterList
        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.[*].id").value(hasItem(trimester.getId())))
            .andExpect(jsonPath("$.[*].name").value(hasItem(DEFAULT_NAME)))
            .andExpect(jsonPath("$.[*].startDate").value(hasItem(DEFAULT_START_DATE.toString())))
            .andExpect(jsonPath("$.[*].endDate").value(hasItem(DEFAULT_END_DATE.toString())))
            .andExpect(jsonPath("$.[*].status").value(hasItem(DEFAULT_STATUS.name())));
    }

    @Test
    void searchTrimestersByYear() throws Exception {
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Primer Trimestre 2025", LocalDate.of(2025, 1, 1), StateTrimester.CERRADO))
        );
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Segundo Trimestre 2026", LocalDate.of(2026, 1, 1), StateTrimester.ACTIVO))
        );

        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("search", "2025"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].name").value(hasItem("Primer Trimestre 2025")));
    }

    @Test
    void searchTrimestersByName() throws Exception {
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.CERRADO))
        );
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Segundo Trimestre", LocalDate.of(2025, 6, 1), StateTrimester.CERRADO))
        );

        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("search", "Primer"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].name").value(hasItem("Primer Trimestre")));
    }

    @Test
    void searchTrimestersByStatus() throws Exception {
        insertedTrimesters.add(trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.ACTIVO)));
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Segundo Trimestre", LocalDate.of(2025, 6, 1), StateTrimester.CERRADO))
        );

        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("status", "ACTIVO"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].status").value(hasItem("ACTIVO")));
    }

    @Test
    void searchTrimestersByStatusClosed() throws Exception {
        insertedTrimesters.add(trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.ACTIVO)));
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Segundo Trimestre", LocalDate.of(2025, 6, 1), StateTrimester.CERRADO))
        );

        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("status", "CERRADO"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].status").value(hasItem("CERRADO")));
    }

    @Test
    void searchTrimestersCombined() throws Exception {
        insertedTrimesters.add(trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.ACTIVO)));
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Primer Trimestre Cerrado", LocalDate.of(2025, 6, 1), StateTrimester.CERRADO))
        );

        restTrimesterMockMvc
            .perform(
                get(ENTITY_API_URL + "/search")
                    .param("search", "Primer")
                    .param("status", "ACTIVO")
            )
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].status").value(hasItem("ACTIVO")));
    }

    @Test
    void searchTrimestersNoResults() throws Exception {
        insertedTrimesters.add(trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.ACTIVO)));

        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("search", "noexiste"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "0"))
            .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void searchTrimestersCaseInsensitive() throws Exception {
        insertedTrimesters.add(trimesterRepository.save(newTrimester("Primer Trimestre", LocalDate.of(2025, 1, 1), StateTrimester.ACTIVO)));
        insertedTrimesters.add(
            trimesterRepository.save(newTrimester("Segundo Trimestre", LocalDate.of(2025, 6, 1), StateTrimester.CERRADO))
        );

        // Stored name is capitalized; the search term is lowercase. The repository
        // regex uses $options: 'i' so the match must be case-insensitive.
        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "/search").param("search", "primer"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].name").value(hasItem("Primer Trimestre")));
    }

    @Test
    void searchTrimestersByDateRange() throws Exception {
        insertedTrimesters.add(
            trimesterRepository.save(
                new Trimester()
                    .name("Q1 2025")
                    .startDate(LocalDate.of(2025, 1, 1))
                    .endDate(LocalDate.of(2025, 3, 31))
                    .status(StateTrimester.CERRADO)
            )
        );
        insertedTrimesters.add(
            trimesterRepository.save(
                new Trimester()
                    .name("Q2 2025")
                    .startDate(LocalDate.of(2025, 4, 1))
                    .endDate(LocalDate.of(2025, 6, 30))
                    .status(StateTrimester.CERRADO)
            )
        );

        restTrimesterMockMvc
            .perform(
                get(ENTITY_API_URL + "/search")
                    .param("from", "2025-04-15")
                    .param("to", "2025-05-15")
            )
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", "1"))
            .andExpect(jsonPath("$.[*].name").value(hasItem("Q2 2025")));
    }

    @Test
    void getAllTrimestersEmpty() throws Exception {
        // No trimester is saved in this test: initTest() only creates an in-memory
        // object, and the Mongo collection is fresh per-test. The list must be empty.
        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(header().string("X-Total-Count", "0"))
            .andExpect(jsonPath("$").isEmpty());
    }

    private Trimester newTrimester(String name, LocalDate startDate, StateTrimester status) {
        return new Trimester().name(name).startDate(startDate).endDate(startDate.plusYears(1)).status(status);
    }

    @Test
    void getTrimester() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        // Get the trimester
        restTrimesterMockMvc
            .perform(get(ENTITY_API_URL_ID, trimester.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.id").value(trimester.getId()))
            .andExpect(jsonPath("$.name").value(DEFAULT_NAME))
            .andExpect(jsonPath("$.startDate").value(DEFAULT_START_DATE.toString()))
            .andExpect(jsonPath("$.endDate").value(DEFAULT_END_DATE.toString()))
            .andExpect(jsonPath("$.status").value(DEFAULT_STATUS.name()));
    }

    @Test
    void getNonExistingTrimester() throws Exception {
        // Get the trimester
        restTrimesterMockMvc.perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE)).andExpect(status().isNotFound());
    }

    @Test
    void putExistingTrimester() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the trimester
        Trimester updatedTrimester = trimesterRepository.findById(trimester.getId()).orElseThrow();
        updatedTrimester.name(UPDATED_NAME).startDate(UPDATED_START_DATE).endDate(UPDATED_END_DATE).status(UPDATED_STATUS);
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(updatedTrimester);

        restTrimesterMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isOk());

        // Validate the Trimester in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedTrimesterToMatchAllProperties(updatedTrimester);
    }

    @Test
    void putNonExistingTrimester() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        trimester.setId(UUID.randomUUID().toString());

        // Create the Trimester
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restTrimesterMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Trimester in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void putTrimesterWithoutIdReturnsBadRequest() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        trimester.setId(null);

        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        restTrimesterMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.idnull"));

        // Validate the Trimester in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void partialUpdateTrimesterWithPatch() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the trimester using partial update
        Trimester partialUpdatedTrimester = new Trimester();
        partialUpdatedTrimester.setId(trimester.getId());

        partialUpdatedTrimester.endDate(UPDATED_END_DATE).status(UPDATED_STATUS);

        restTrimesterMockMvc
            .perform(
                patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(partialUpdatedTrimester))
            )
            .andExpect(status().isOk());

        // Validate the Trimester in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertTrimesterUpdatableFieldsEquals(
            createUpdateProxyForBean(partialUpdatedTrimester, trimester),
            getPersistedTrimester(trimester)
        );
    }

    @Test
    void fullUpdateTrimesterWithPatch() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the trimester using partial update
        Trimester partialUpdatedTrimester = new Trimester();
        partialUpdatedTrimester.setId(trimester.getId());

        partialUpdatedTrimester.name(UPDATED_NAME).startDate(UPDATED_START_DATE).endDate(UPDATED_END_DATE).status(UPDATED_STATUS);

        restTrimesterMockMvc
            .perform(
                patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(partialUpdatedTrimester))
            )
            .andExpect(status().isOk());

        // Validate the Trimester in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertTrimesterUpdatableFieldsEquals(partialUpdatedTrimester, getPersistedTrimester(partialUpdatedTrimester));
    }

    @Test
    void patchNonExistingTrimester() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        trimester.setId(UUID.randomUUID().toString());

        // Create the Trimester
        TrimesterDTO trimesterDTO = trimesterMapper.toDto(trimester);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(trimesterDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Trimester in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void deleteTrimester() throws Exception {
        // Initialize the database
        insertedTrimester = trimesterRepository.save(trimester);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the trimester
        restTrimesterMockMvc
            .perform(delete(ENTITY_API_URL_ID, trimester.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    // -----------------------------------------------------------------
    // PATCH state-based edit rules
    // -----------------------------------------------------------------

    private Trimester saveTrimester(String name, LocalDate start, LocalDate end, StateTrimester status) {
        Trimester t = new Trimester().name(name).startDate(start).endDate(end).status(status);
        insertedTrimesters.add(trimesterRepository.save(t));
        return t;
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchClosedTrimesterRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester closed = saveTrimester("Cerrado", today.minusDays(40), today.minusDays(10), StateTrimester.CERRADO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(closed.getId());
        dto.setName("Cambio");

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-not-editable"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchActiveTrimesterStartDateChangeRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester active = saveTrimester("Activo", today.minusDays(10), today.plusDays(10), StateTrimester.ACTIVO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(active.getId());
        dto.setStartDate(today.plusDays(5));

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-start-date-locked"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchActiveTrimesterEndDateInPastRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester active = saveTrimester("Activo", today.minusDays(10), today.plusDays(10), StateTrimester.ACTIVO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(active.getId());
        dto.setEndDate(today.minusDays(1));

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-end-date-in-past"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchFutureTrimesterNonFutureStartDateRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester future = saveTrimester("Futuro", today.plusDays(10), today.plusDays(40), StateTrimester.FUTURO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(future.getId());
        dto.setStartDate(today);

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-start-date-must-be-future"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchReversedDatesRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester future = saveTrimester("Futuro", today.plusDays(10), today.plusDays(40), StateTrimester.FUTURO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(future.getId());
        dto.setEndDate(today.plusDays(5));

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-order"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchOverlapWithOtherTrimesterRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester a = saveTrimester("A", today.plusDays(10), today.plusDays(40), StateTrimester.FUTURO);
        saveTrimester("B", today.plusDays(20), today.plusDays(50), StateTrimester.FUTURO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(a.getId());
        dto.setStartDate(today.plusDays(15));

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-dates-overlap"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchSelfOverlapAllowed() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester a = saveTrimester("A", today.plusDays(10), today.plusDays(40), StateTrimester.FUTURO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(a.getId());
        dto.setStartDate(today.plusDays(12));

        var returned = om.readValue(
            restTrimesterMockMvc
                .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );
        assertThat(returned.getStartDate()).isEqualTo(today.plusDays(12));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchAdjacentDatesAllowed() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester a = saveTrimester("A", today.minusDays(5), today.plusDays(5), StateTrimester.ACTIVO);
        saveTrimester("B", today.plusDays(30), today.plusDays(60), StateTrimester.FUTURO);

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(a.getId());
        dto.setEndDate(today.plusDays(29));

        var returned = om.readValue(
            restTrimesterMockMvc
                .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            TrimesterDTO.class
        );
        assertThat(returned.getEndDate()).isEqualTo(today.plusDays(29));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.ADMIN)
    void patchStartDateChangeWithAttendanceRejected() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        Trimester future = saveTrimester("Futuro", today.plusDays(10), today.plusDays(40), StateTrimester.FUTURO);

        ClassSection section = new ClassSection().subjectName("Matemáticas").isActive(true);
        insertedClassSections.add(classSectionRepository.save(section));

        ClassSchedule schedule = new ClassSchedule()
            .startTime(LocalTime.of(8, 0))
            .endTime(LocalTime.of(10, 0))
            .trimester(future)
            .classSection(section);
        insertedClassSchedules.add(classScheduleRepository.save(schedule));

        Attendance attendance = new Attendance().date(today).stateAttendance(StateAttendance.PRESENTE).classSection(section);
        insertedAttendances.add(attendanceRepository.save(attendance));

        TrimesterDTO dto = new TrimesterDTO();
        dto.setId(future.getId());
        dto.setStartDate(today.plusDays(20));

        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.type").value("https://www.jhipster.tech/problem/trimester-attendance-start-date"));
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void createTrimesterAsNonAdminReturnsForbidden() throws Exception {
        TrimesterDTO dto = trimesterMapper.toDto(
            new Trimester().name("Forbidden").startDate(LocalDate.now().plusDays(5)).endDate(LocalDate.now().plusDays(60))
        );
        restTrimesterMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(dto)))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void updateTrimesterAsNonAdminReturnsForbidden() throws Exception {
        TrimesterDTO dto = trimesterMapper.toDto(
            new Trimester().name("Forbidden").startDate(LocalDate.now().plusDays(5)).endDate(LocalDate.now().plusDays(60))
        );
        dto.setId("000000000000000000000001");
        restTrimesterMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(dto)))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void partialUpdateTrimesterAsNonAdminReturnsForbidden() throws Exception {
        TrimesterDTO dto = new TrimesterDTO();
        dto.setId("000000000000000000000001");
        restTrimesterMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(dto)))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void deleteTrimesterAsNonAdminReturnsForbidden() throws Exception {
        restTrimesterMockMvc
            .perform(delete(ENTITY_API_URL + "/000000000000000000000001").accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void getTrimesterAsNonAdminReturnsForbidden() throws Exception {
        insertedTrimester = trimesterRepository.save(trimester);

        restTrimesterMockMvc.perform(get(ENTITY_API_URL_ID, trimester.getId())).andExpect(status().isForbidden());
    }

    protected long getRepositoryCount() {
        return trimesterRepository.count();
    }

    protected void assertIncrementedRepositoryCount(long countBefore) {
        assertThat(countBefore + 1).isEqualTo(getRepositoryCount());
    }

    protected void assertDecrementedRepositoryCount(long countBefore) {
        assertThat(countBefore - 1).isEqualTo(getRepositoryCount());
    }

    protected void assertSameRepositoryCount(long countBefore) {
        assertThat(countBefore).isEqualTo(getRepositoryCount());
    }

    protected Trimester getPersistedTrimester(Trimester trimester) {
        return trimesterRepository.findById(trimester.getId()).orElseThrow();
    }

    protected void assertPersistedTrimesterToMatchAllProperties(Trimester expectedTrimester) {
        assertTrimesterAllPropertiesEquals(expectedTrimester, getPersistedTrimester(expectedTrimester));
    }

    protected void assertPersistedTrimesterToMatchUpdatableProperties(Trimester expectedTrimester) {
        assertTrimesterAllUpdatablePropertiesEquals(expectedTrimester, getPersistedTrimester(expectedTrimester));
    }
}
