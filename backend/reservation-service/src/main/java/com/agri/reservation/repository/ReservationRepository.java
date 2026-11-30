package com.agri.reservation.repository;

import com.agri.reservation.model.Reservation;
import com.agri.reservation.model.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findByUserId(Long userId);
    List<Reservation> findByEquipmentId(Long equipmentId);
    List<Reservation> findByEquipmentIdIn(List<Long> equipmentIds);
    List<Reservation> findByStatus(ReservationStatus status);

    @Query("SELECT COUNT(r) > 0 FROM Reservation r WHERE r.equipmentId = :equipmentId " +
           "AND r.status <> com.agri.reservation.model.ReservationStatus.CANCELLED " +
           "AND r.startDate < :endDate AND r.endDate > :startDate")
    boolean existsOverlappingReservation(@Param("equipmentId") Long equipmentId,
                                         @Param("startDate") LocalDateTime startDate,
                                         @Param("endDate") LocalDateTime endDate);
}
