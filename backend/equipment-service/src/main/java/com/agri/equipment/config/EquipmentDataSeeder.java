package com.agri.equipment.config;

import com.agri.equipment.model.Equipment;
import com.agri.equipment.model.EquipmentCategory;
import com.agri.equipment.model.EquipmentStatus;
import com.agri.equipment.repository.EquipmentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Component
@ConditionalOnProperty(name = "equipment.seeder.enabled", havingValue = "true", matchIfMissing = false)
@Slf4j
public class EquipmentDataSeeder implements CommandLineRunner {

    private final EquipmentRepository equipmentRepository;
    private final Long configuredOwnerId;
    private final boolean ownerVerified;

    public EquipmentDataSeeder(
            EquipmentRepository equipmentRepository,
            @Value("${equipment.seeder.owner-id:#{null}}") Long configuredOwnerId,
            @Value("${equipment.seeder.owner-verified:false}") boolean ownerVerified) {
        this.equipmentRepository = equipmentRepository;
        this.configuredOwnerId = configuredOwnerId;
        this.ownerVerified = ownerVerified;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (configuredOwnerId == null || configuredOwnerId <= 0 || !ownerVerified) {
            log.warn("EquipmentDataSeeder: seeding ignoré car aucun propriétaire AGENCY valide et vérifié n'est configuré (equipment.seeder.owner-id / equipment.seeder.owner-verified).");
            return;
        }

        if (equipmentRepository.count() > 0) {
            log.info("EquipmentDataSeeder: base de données déjà initialisée, aucun équipement inséré.");
            return;
        }

        log.info("EquipmentDataSeeder: initialisation du jeu de données réaliste pour l'agence ownerId={}...", configuredOwnerId);

        List<Equipment> sampleEquipments = List.of(
                Equipment.builder()
                        .name("Tracteur John Deere 6155M")
                        .description("Tracteur polyvalent 155 ch avec cabine suspendue et relevage avant puissant.")
                        .category(EquipmentCategory.TRACTOR)
                        .pricePerDay(new BigDecimal("350.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Meknès, Fès-Meknès")
                        .imageUrl("/img-test/tractor.jpg")
                        .horsePower(155)
                        .year(2022)
                        .instantBook(true)
                        .build(),

                Equipment.builder()
                        .name("Moissonneuse-Batteuse Claas Lexion 670")
                        .description("Moissonneuse haute performance avec barre de coupe de 7.5m, idéale pour céréales.")
                        .category(EquipmentCategory.HARVESTER)
                        .pricePerDay(new BigDecimal("950.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Fès, Fès-Meknès")
                        .imageUrl("/img-test/harvester.jpg")
                        .horsePower(435)
                        .year(2020)
                        .instantBook(false)
                        .build(),

                Equipment.builder()
                        .name("Semoir de précision Monosem NG Plus 4")
                        .description("Semoir monograine 6 rangs pneumatique pour maïs, tournesol et betteraves.")
                        .category(EquipmentCategory.SEEDER)
                        .pricePerDay(new BigDecimal("180.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Beni Mellal, Béni Mellal-Khénifra")
                        .imageUrl("/img-test/seeder.jpg")
                        .horsePower(null)
                        .year(2021)
                        .instantBook(true)
                        .build(),

                Equipment.builder()
                        .name("Charrue réversible Kuhn Vari-Master 123")
                        .description("Charrue portée réversible 4 corps avec sécurité non-stop hydraulique.")
                        .category(EquipmentCategory.PLOW)
                        .pricePerDay(new BigDecimal("130.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Settat, Casablanca-Settat")
                        .imageUrl("/img-test/plow.jpg")
                        .horsePower(null)
                        .year(2019)
                        .instantBook(false)
                        .build(),

                Equipment.builder()
                        .name("Enrouleur d'irrigation Bauer Rainstar T61")
                        .description("Enrouleur automatique avec tuyau PE de 400m et canon longue portée.")
                        .category(EquipmentCategory.IRRIGATION)
                        .pricePerDay(new BigDecimal("210.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Larache, Tanger-Tétouan-Al Hoceïma")
                        .imageUrl("/img-test/irrigation.jpg")
                        .horsePower(null)
                        .year(2023)
                        .instantBook(true)
                        .build(),

                Equipment.builder()
                        .name("Pulvérisateur traîné Berthoud Tracker 3200")
                        .description("Pulvérisateur 3200 litres avec rampe aluminium Axiale de 28m et régulation DPAE.")
                        .category(EquipmentCategory.SPRAYER)
                        .pricePerDay(new BigDecimal("260.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Berkane, Oriental")
                        .imageUrl("/img-test/sprayer.jpg")
                        .horsePower(null)
                        .year(2021)
                        .instantBook(false)
                        .build(),

                Equipment.builder()
                        .name("Remorque benne basculante Maupu 18T")
                        .description("Benne agricole double essieu boggie avec porte hydraulique automatique.")
                        .category(EquipmentCategory.TRAILER)
                        .pricePerDay(new BigDecimal("140.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Kénitra, Rabat-Salé-Kénitra")
                        .imageUrl("/img-test/trailer.jpg")
                        .horsePower(null)
                        .year(2022)
                        .instantBook(true)
                        .build(),

                Equipment.builder()
                        .name("Broyeur de branches et résidus Nobili BNU 200")
                        .description("Broyeur lourd pour l'entretien des vergers, bordures et résidus de culture.")
                        .category(EquipmentCategory.OTHER)
                        .pricePerDay(new BigDecimal("110.00"))
                        .status(EquipmentStatus.OPERATIONAL)
                        .isAvailable(true)
                        .ownerId(configuredOwnerId)
                        .location("Taroudant, Souss-Massa")
                        .imageUrl("/img-test/other.jpg")
                        .horsePower(null)
                        .year(2020)
                        .instantBook(false)
                        .build()
        );

        equipmentRepository.saveAll(sampleEquipments);
        log.info("EquipmentDataSeeder: {} équipements échantillons insérés avec succès.", sampleEquipments.size());
    }
}
