package com.agri.equipment.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.util.List;

/**
 * Ensures backward-compatible PostgreSQL column types on existing databases
 * after Hibernate ddl-auto=update initialization.
 */
@Component
@Order(0)
@Slf4j
public class EquipmentSchemaCompatibilityInitializer implements ApplicationRunner {

    private static final String ADVISORY_LOCK_KEY = "equipments_image_url_text_migration";
    private static final String COLUMN_TYPE_QUERY =
            "SELECT data_type FROM information_schema.columns " +
            "WHERE table_schema = current_schema() " +
            "AND table_name = 'equipments' " +
            "AND column_name = 'image_url'";
    private static final String ALTER_IMAGE_URL_SQL =
            "ALTER TABLE equipments ALTER COLUMN image_url TYPE TEXT";

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;

    public EquipmentSchemaCompatibilityInitializer(
            JdbcTemplate jdbcTemplate,
            PlatformTransactionManager transactionManager) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!isPostgreSql()) {
            log.info("Skipping PostgreSQL schema compatibility check (non-PostgreSQL database detected).");
            return;
        }

        transactionTemplate.executeWithoutResult(status -> {
            log.info("Acquiring PostgreSQL advisory lock for equipments.image_url schema check...");
            jdbcTemplate.queryForObject(
                    "SELECT pg_advisory_xact_lock(hashtext(?))",
                    Object.class,
                    ADVISORY_LOCK_KEY
            );

            List<String> types = jdbcTemplate.queryForList(COLUMN_TYPE_QUERY, String.class);
            if (types.isEmpty()) {
                log.info("Column equipments.image_url not found in current schema; skipping migration.");
                return;
            }

            String currentType = types.get(0);
            if ("text".equalsIgnoreCase(currentType)) {
                log.info("Column equipments.image_url is already of type TEXT; no migration needed.");
                return;
            }

            if (isVarcharType(currentType)) {
                log.info("Migrating equipments.image_url from '{}' to TEXT in current schema...", currentType);
                jdbcTemplate.execute(ALTER_IMAGE_URL_SQL);
                log.info("Successfully migrated equipments.image_url to TEXT.");
                return;
            }

            log.info("Column equipments.image_url has type '{}'; no VARCHAR->TEXT migration applied.", currentType);
        });
    }

    private boolean isPostgreSql() {
        DataSource dataSource = jdbcTemplate.getDataSource();
        if (dataSource == null) {
            throw new IllegalStateException("DataSource is null during schema compatibility check.");
        }
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData metaData = connection.getMetaData();
            String productName = metaData != null ? metaData.getDatabaseProductName() : "";
            return productName != null && productName.toLowerCase().contains("postgresql");
        } catch (Exception ex) {
            log.error("Failed to inspect database metadata during schema compatibility check.", ex);
            throw new IllegalStateException("Unable to inspect database metadata for schema migration.", ex);
        }
    }

    private boolean isVarcharType(String dataType) {
        if (dataType == null) {
            return false;
        }
        String normalized = dataType.trim().toLowerCase();
        return "character varying".equals(normalized) || "varchar".equals(normalized);
    }
}
