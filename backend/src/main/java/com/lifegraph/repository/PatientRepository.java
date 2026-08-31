package com.lifegraph.repository;

import com.lifegraph.model.OrganType;
import com.lifegraph.model.Patient;
import com.lifegraph.model.PatientStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findByNeededOrganTypeAndStatus(OrganType organType, PatientStatus status);
    List<Patient> findByStatus(PatientStatus status);
}
