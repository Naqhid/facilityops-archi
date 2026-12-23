package com.facilityops.repository;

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
 * Calls the ASSIGN_ASSET and RETURN_ASSET stored procedures (database/04_procedures.sql).
 * Both run on the connection of the surrounding Spring transaction and never commit.
 * Errors are raised as DataAccessException; AssignmentService converts them with OracleProcedureErrors.
 * Parameters are declared in the exact order of each procedure's signature.
 */
@Repository
public class AssignmentProcedureRepository {

    private final SimpleJdbcCall assignAssetCall;
    private final SimpleJdbcCall returnAssetCall;

    public AssignmentProcedureRepository(JdbcTemplate jdbcTemplate) {
        this.assignAssetCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("ASSIGN_ASSET")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ASSET_ID", Types.NUMERIC),
                        new SqlParameter("P_EMPLOYEE_ID", Types.NUMERIC),
                        new SqlParameter("P_ASSIGNED_DATE", Types.DATE),
                        new SqlParameter("P_NOTES", Types.VARCHAR),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR),
                        new SqlOutParameter("P_ASSIGNMENT_ID", Types.NUMERIC));

        this.returnAssetCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("RETURN_ASSET")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ASSET_ID", Types.NUMERIC),
                        new SqlParameter("P_RETURN_DATE", Types.DATE),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR),
                        new SqlOutParameter("P_ASSIGNMENT_ID", Types.NUMERIC));
    }

    /** Assigns an AVAILABLE asset to an ACTIVE employee. Returns the new assignment id. */
    public long assignAsset(Long assetId, Long employeeId, LocalDate assignedDate, String notes, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_ASSET_ID", assetId)
                .addValue("P_EMPLOYEE_ID", employeeId)
                .addValue("P_ASSIGNED_DATE", toSqlDate(assignedDate), Types.DATE)
                .addValue("P_NOTES", notes)
                .addValue("P_PERFORMED_BY", performedBy);
        Map<String, Object> out = assignAssetCall.execute(in);
        return ((Number) out.get("P_ASSIGNMENT_ID")).longValue();
    }

    /** Closes the active assignment of the asset and makes the asset AVAILABLE. Returns the assignment id. */
    public long returnAsset(Long assetId, LocalDate returnDate, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_ASSET_ID", assetId)
                .addValue("P_RETURN_DATE", toSqlDate(returnDate), Types.DATE)
                .addValue("P_PERFORMED_BY", performedBy);
        Map<String, Object> out = returnAssetCall.execute(in);
        return ((Number) out.get("P_ASSIGNMENT_ID")).longValue();
    }

    private static java.sql.Date toSqlDate(LocalDate date) {
        return date == null ? null : java.sql.Date.valueOf(date);
    }
}
