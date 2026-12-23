package com.facilityops.repository;

import com.facilityops.entity.AssetCategory;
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
 * Calls the ADD_ASSET stored procedure (database/04_procedures.sql).
 * The JdbcTemplate shares the connection of the surrounding Spring transaction, so the procedure
 * runs in the same transaction as the JPA work done by AssetService. The procedure never commits.
 * Errors are raised as DataAccessException; AssetService converts them with OracleProcedureErrors.
 */
@Repository
public class AssetProcedureRepository {

    private final SimpleJdbcCall addAssetCall;

    public AssetProcedureRepository(JdbcTemplate jdbcTemplate) {
        // Parameters are declared explicitly, in the exact order of the procedure signature,
        // so no metadata lookup against the database is needed.
        this.addAssetCall = new SimpleJdbcCall(jdbcTemplate)
                .withProcedureName("ADD_ASSET")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ASSET_CODE", Types.VARCHAR),
                        new SqlParameter("P_NAME", Types.VARCHAR),
                        new SqlParameter("P_CATEGORY", Types.VARCHAR),
                        new SqlParameter("P_PURCHASE_DATE", Types.DATE),
                        new SqlParameter("P_COST", Types.NUMERIC),
                        new SqlParameter("P_BUILDING_ID", Types.NUMERIC),
                        new SqlParameter("P_ROOM_ID", Types.NUMERIC),
                        new SqlParameter("P_PERFORMED_BY", Types.VARCHAR),
                        new SqlOutParameter("P_ASSET_ID", Types.NUMERIC));
    }

    /** Creates an AVAILABLE asset and returns its generated id. */
    public long addAsset(String assetCode, String name, AssetCategory category, LocalDate purchaseDate,
                         BigDecimal cost, Long buildingId, Long roomId, String performedBy) {
        MapSqlParameterSource in = new MapSqlParameterSource()
                .addValue("P_ASSET_CODE", assetCode)
                .addValue("P_NAME", name)
                .addValue("P_CATEGORY", category.name())
                .addValue("P_PURCHASE_DATE", purchaseDate == null ? null : java.sql.Date.valueOf(purchaseDate), Types.DATE)
                .addValue("P_COST", cost)
                .addValue("P_BUILDING_ID", buildingId)
                .addValue("P_ROOM_ID", roomId)
                .addValue("P_PERFORMED_BY", performedBy);
        Map<String, Object> out = addAssetCall.execute(in);
        return ((Number) out.get("P_ASSET_ID")).longValue();
    }
}
