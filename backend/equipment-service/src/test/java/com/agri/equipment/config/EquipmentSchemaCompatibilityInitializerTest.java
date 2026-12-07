package com.agri.equipment.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EquipmentSchemaCompatibilityInitializerTest {

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Mock
    private PlatformTransactionManager transactionManager;

    @Mock
    private DataSource dataSource;

    @Mock
    private Connection connection;

    @Mock
    private DatabaseMetaData metaData;

    private void mockDatabaseProduct(String productName) throws Exception {
        when(jdbcTemplate.getDataSource()).thenReturn(dataSource);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.getMetaData()).thenReturn(metaData);
        when(metaData.getDatabaseProductName()).thenReturn(productName);
    }

    @Test
    void run_skipsNonPostgreSqlDatabase() throws Exception {
        mockDatabaseProduct("H2");

        EquipmentSchemaCompatibilityInitializer initializer =
                new EquipmentSchemaCompatibilityInitializer(jdbcTemplate, transactionManager);
        initializer.run(new DefaultApplicationArguments());

        verify(jdbcTemplate, never()).queryForObject(anyString(), eq(Object.class), any());
        verify(jdbcTemplate, never()).execute(anyString());
    }

    @Test
    void run_migratesVarcharImageUrlToTextWithAdvisoryLock() throws Exception {
        mockDatabaseProduct("PostgreSQL");
        when(jdbcTemplate.queryForObject(anyString(), eq(Object.class), any())).thenReturn(null);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class)))
                .thenReturn(List.of("character varying"));

        EquipmentSchemaCompatibilityInitializer initializer =
                new EquipmentSchemaCompatibilityInitializer(jdbcTemplate, transactionManager);
        initializer.run(new DefaultApplicationArguments());

        InOrder inOrder = inOrder(jdbcTemplate);
        inOrder.verify(jdbcTemplate).queryForObject(
                eq("SELECT pg_advisory_xact_lock(hashtext(?))"),
                eq(Object.class),
                eq("equipments_image_url_text_migration"));
        inOrder.verify(jdbcTemplate).queryForList(anyString(), eq(String.class));
        inOrder.verify(jdbcTemplate).execute("ALTER TABLE equipments ALTER COLUMN image_url TYPE TEXT");
    }

    @Test
    void run_skipsAlterWhenAlreadyText() throws Exception {
        mockDatabaseProduct("PostgreSQL");
        when(jdbcTemplate.queryForObject(anyString(), eq(Object.class), any())).thenReturn(null);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class)))
                .thenReturn(List.of("text"));

        EquipmentSchemaCompatibilityInitializer initializer =
                new EquipmentSchemaCompatibilityInitializer(jdbcTemplate, transactionManager);
        initializer.run(new DefaultApplicationArguments());

        verify(jdbcTemplate, never()).execute(anyString());
    }

    @Test
    void run_skipsAlterWhenColumnMissing() throws Exception {
        mockDatabaseProduct("PostgreSQL");
        when(jdbcTemplate.queryForObject(anyString(), eq(Object.class), any())).thenReturn(null);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class)))
                .thenReturn(Collections.emptyList());

        EquipmentSchemaCompatibilityInitializer initializer =
                new EquipmentSchemaCompatibilityInitializer(jdbcTemplate, transactionManager);
        initializer.run(new DefaultApplicationArguments());

        verify(jdbcTemplate, never()).execute(anyString());
    }

    @Test
    void run_propagatesExceptionWhenAlterFails() throws Exception {
        mockDatabaseProduct("PostgreSQL");
        when(jdbcTemplate.queryForObject(anyString(), eq(Object.class), any())).thenReturn(null);
        when(jdbcTemplate.queryForList(anyString(), eq(String.class)))
                .thenReturn(List.of("character varying"));
        doThrow(new RuntimeException("permission denied"))
                .when(jdbcTemplate).execute("ALTER TABLE equipments ALTER COLUMN image_url TYPE TEXT");

        EquipmentSchemaCompatibilityInitializer initializer =
                new EquipmentSchemaCompatibilityInitializer(jdbcTemplate, transactionManager);

        assertThrows(RuntimeException.class, () -> initializer.run(new DefaultApplicationArguments()));
    }
}
