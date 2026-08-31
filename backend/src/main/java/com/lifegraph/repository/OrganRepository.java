package com.lifegraph.repository;

import com.lifegraph.model.Organ;
import com.lifegraph.model.OrganStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrganRepository extends JpaRepository<Organ, Long> {
    List<Organ> findByStatus(OrganStatus status);
}
