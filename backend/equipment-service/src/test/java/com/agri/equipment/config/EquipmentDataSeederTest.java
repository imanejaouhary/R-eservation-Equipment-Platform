package com.agri.equipment.config;

import com.agri.equipment.model.Equipment;
import com.agri.equipment.repository.EquipmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EquipmentDataSeederTest {

    @Mock
    private EquipmentRepository equipmentRepository;

    @Test
    void run_skipsSeeding_whenOwnerIdMissing() {
        EquipmentDataSeeder seeder = new EquipmentDataSeeder(equipmentRepository, null, true);
        seeder.run();

        verify(equipmentRepository, never()).saveAll(anyList());
    }

    @Test
    void run_skipsSeeding_whenOwnerNotVerified() {
        EquipmentDataSeeder seeder = new EquipmentDataSeeder(equipmentRepository, 42L, false);
        seeder.run();

        verify(equipmentRepository, never()).saveAll(anyList());
    }

    @Test
    void run_skipsSeeding_whenDatabaseNotEmpty() {
        when(equipmentRepository.count()).thenReturn(3L);
        EquipmentDataSeeder seeder = new EquipmentDataSeeder(equipmentRepository, 42L, true);
        seeder.run();

        verify(equipmentRepository, never()).saveAll(anyList());
    }

    @Test
    void run_seedsWithConfiguredOwner_whenVerifiedAndEmpty() {
        when(equipmentRepository.count()).thenReturn(0L);
        EquipmentDataSeeder seeder = new EquipmentDataSeeder(equipmentRepository, 42L, true);
        seeder.run();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Equipment>> captor = ArgumentCaptor.forClass(List.class);
        verify(equipmentRepository).saveAll(captor.capture());

        List<Equipment> saved = captor.getValue();
        assertThat(saved).isNotEmpty();
        assertThat(saved).allSatisfy(eq -> assertThat(eq.getOwnerId()).isEqualTo(42L));
    }
}
