package com.facilityops.repository;

import java.math.BigDecimal;
import java.sql.Types;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlOutParameter;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.stereotype.Repository;

/**
 * Calls CREATE_WORK_ORDER, COMPLETE_WORK_ORDER and LOG_ACTIVITY (database/04_procedures.sql).
 * They run on the connection of the surrounding Spring transaction and never commit.
 * Errors are raised as DataAccessException; the services convert them with OracleProcedureErrors.
 * Parameters are declared in the exact order of each procedure's signature.
 */
@Repository
public class MaintenanceProcedureRepository {

    /** Result of CREATE_WORK_ORDER. */
    public record CreatedWorkOrder(long workOrderId, String woNumber) {
    }

    private final SimpleJdbcCall createWorkOrderCall;
    private final SimpleJdbcCall completeWorkOrderCall;
    private final SimpleJdbcCall logActivityCall;

    public MaintenanceProcedureRepository(JdbcTemplate jdbcTemplate) {
        this.createWorkOrderCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("CREATE_WORK_ORDER")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_REQUEST_ID", Types.NUMERIC),
                        new SqlParameter("P_ASSIGNED_TO", Types.NUMERIC),
                        new SqlParameter("P_WORK_DESCRIPTION", Types.VARCHAR),
                        new SqlParameter("P_SCHEDULED_DATE", Types.DATE),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR),
                        new SqlOutParameter("P_WORK_ORDER_ID", Types.NUMERIC),
                        new SqlOutParameter("P_WO_NUMBER", Types.VARCHAR));

        this.completeWorkOrderCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("COMPLETE_WORK_ORDER")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_WORK_ORDER_ID", Types.NUMERIC),
                        new SqlParameter("P_COST", Types.NUMERIC),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR));

        this.logActivityCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("LOG_ACTIVITY")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ENTITY_TYPE", Types.VARCHAR),
                        new SqlParameter("P_ENTITY_ID", Types.NUMERIC),
                        new SqlParameter("P_ACTION", Types.VARCHAR),
                        new SqlParameter("P_DESCRIPTION", Types.VARCHAR),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR));
    }

    /** Converts an OPEN request into a PENDING work order and sets the request to IN_PROGRESS. */
    public CreatedWorkOrder createWorkOrder(
            Long requestId, Long assignedTo, String workDescription, LocalDate scheduledDate, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_REQUEST_ID", requestId)
                .addValue("P_ASSIGNED_TO", assignedTo)
                .addValue("P_WORK_DESCRIPTION", workDescription)
                .addValue("P_SCHEDULED_DATE", scheduledDate == null ? null : java.sql.Date.valueOf(scheduledDate), Types.DATE)
                .addValue("P_PERFORMED_BY", performedBy);
        Map<String, Object> out = createWorkOrderCall.execute(in);
        return new CreatedWorkOrder(((Number) out.get("P_WORK_ORDER_ID")).longValue(), (String) out.get("P_WO_NUMBER"));
    }

    /** Completes the work order with its actual cost, resolves the request and releases the asset. */
    public void completeWorkOrder(Long workOrderId, BigDecimal cost, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_WORK_ORDER_ID", workOrderId)
                .addValue("P_COST", cost)
                .addValue("P_PERFORMED_BY", performedBy);
        completeWorkOrderCall.execute(in);
    }

    /** Writes one row to ACTIVITY_LOG (the dashboard's recent activities). */
    public void logActivity(String entityType, Long entityId, String action, String description, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_ENTITY_TYPE", entityType)
                .addValue("P_ENTITY_ID", entityId)
                .addValue("P_ACTION", action)
                .addValue("P_DESCRIPTION", description)
                .addValue("P_PERFORMED_BY", performedBy);
        logActivityCall.execute(in);
    }
}
