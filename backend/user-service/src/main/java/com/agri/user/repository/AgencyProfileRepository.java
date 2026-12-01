package com.agri.user.repository;

import com.agri.user.entity.AgencyProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AgencyProfileRepository extends JpaRepository<AgencyProfile, Long> {
    Optional<AgencyProfile> findByUserId(Long userId);
    List<AgencyProfile> findByUserIdIn(Collection<Long> userIds);
}
