package com.lifegraph.config;

import com.lifegraph.graph.HospitalGraph;
import com.lifegraph.model.*;
import com.lifegraph.repository.DonorRepository;
import com.lifegraph.repository.HospitalRepository;
import com.lifegraph.repository.OrganRepository;
import com.lifegraph.repository.PatientRepository;
import com.lifegraph.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds the in-memory H2 database with real Hyderabad hospitals and
 * populates the {@link HospitalGraph} with bidirectional edges
 * representing road distances and travel times between hospitals.
 *
 * <p>Also seeds sample donors, patients, and organs for demo purposes.
 */
@Configuration
public class GraphConfig {

    private static final Logger log = LoggerFactory.getLogger(GraphConfig.class);

    @Bean
    public CommandLineRunner seedData(HospitalRepository hospitalRepo,
                                     HospitalGraph       graph,
                                     DonorRepository     donorRepo,
                                     PatientRepository   patientRepo,
                                     OrganRepository     organRepo,
                                     UserRepository      userRepo,
                                     PasswordEncoder     passwordEncoder) {
        return args -> {

            // ── 1. Seed Hyderabad hospital nodes ──────────────────────────────
            Hospital nims       = save(hospitalRepo, "NIMS",
                    "Punjagutta, Hyderabad", 17.4239, 78.4472,
                    List.of("HEART", "KIDNEY", "LIVER", "LUNG", "PANCREAS"));

            Hospital gandhi     = save(hospitalRepo, "Gandhi Hospital",
                    "Secunderabad, Hyderabad", 17.4399, 78.4983,
                    List.of("KIDNEY", "LIVER"));

            Hospital yashoda    = save(hospitalRepo, "Yashoda Hospital Secunderabad",
                    "SP Road, Secunderabad", 17.4415, 78.5013,
                    List.of("HEART", "KIDNEY", "LIVER", "LUNG"));

            Hospital apollo     = save(hospitalRepo, "Apollo Jubilee Hills",
                    "Road No.72, Jubilee Hills", 17.4325, 78.4071,
                    List.of("HEART", "KIDNEY", "LIVER", "LUNG", "PANCREAS"));

            Hospital kims       = save(hospitalRepo, "KIMS Hospital Kondapur",
                    "Minister Road, Kondapur", 17.4727, 78.3594,
                    List.of("HEART", "KIDNEY", "LIVER"));

            Hospital care       = save(hospitalRepo, "CARE Hospitals Banjara Hills",
                    "Road No.1, Banjara Hills", 17.4180, 78.4480,
                    List.of("KIDNEY", "LIVER", "PANCREAS"));

            Hospital aig        = save(hospitalRepo, "AIG Hospitals Gachibowli",
                    "Survey No.136, Gachibowli", 17.4400, 78.3489,
                    List.of("LIVER", "PANCREAS"));

            Hospital yashodaS   = save(hospitalRepo, "Yashoda Somajiguda",
                    "Raj Bhavan Road, Somajiguda", 17.4252, 78.4541,
                    List.of("HEART", "KIDNEY"));

            // ── 2. Register nodes in graph ────────────────────────────────────
            for (Hospital h : hospitalRepo.findAll()) {
                graph.addNode(h.getId());
            }

            // ── 3. Add road edges (bidirectional): distKm, timeMin ────────────
            // Gandhi ↔ NIMS               3.2 km   8 min
            graph.addEdge(gandhi.getId(),   nims.getId(),      3.2,  8.0);
            // NIMS ↔ Yashoda Secunderabad 12.4 km  22 min
            graph.addEdge(nims.getId(),     yashoda.getId(),  12.4, 22.0);
            // NIMS ↔ CARE                  2.1 km   6 min
            graph.addEdge(nims.getId(),     care.getId(),      2.1,  6.0);
            // NIMS ↔ Yashoda Somajiguda    1.4 km   5 min
            graph.addEdge(nims.getId(),     yashodaS.getId(),  1.4,  5.0);
            // Apollo ↔ KIMS               8.1 km  18 min
            graph.addEdge(apollo.getId(),   kims.getId(),      8.1, 18.0);
            // Apollo ↔ CARE               3.2 km   8 min
            graph.addEdge(apollo.getId(),   care.getId(),      3.2,  8.0);
            // CARE ↔ Gandhi               9.7 km  25 min
            graph.addEdge(care.getId(),     gandhi.getId(),    9.7, 25.0);
            // Yashoda Somajiguda ↔ AIG   11.2 km  20 min
            graph.addEdge(yashodaS.getId(), aig.getId(),      11.2, 20.0);
            // KIMS ↔ AIG                  5.8 km  14 min
            graph.addEdge(kims.getId(),     aig.getId(),       5.8, 14.0);
            // Yashoda Secunderabad ↔ Gandhi 0.8 km  3 min
            graph.addEdge(yashoda.getId(),  gandhi.getId(),    0.8,  3.0);

            log.info("Hospital graph seeded: {} nodes, {} hospitals",
                     graph.getAllNodeIds().size(), hospitalRepo.count());

            // ── 4. Seed sample Donors ─────────────────────────────────────────
            // d1: O+ donor at NIMS — compatible with O+ and AB+ recipients
            Donor d1 = donorRepo.save(new Donor("Rahul Sharma",  34, "O+", "A2,A24,B7,B44,DR4,DR15",  nims.getId()));
            // d2: A+ donor at Apollo — compatible with A+ and AB+ recipients
            Donor d2 = donorRepo.save(new Donor("Priya Nair",    28, "A+", "A1,A3,B8,B35,DR3,DR7",    apollo.getId()));

            // ── 5. Seed sample Patients (all WAITING so matching engine finds them) ─
            // HEART patients — compatible with O+ organ (d1)
            Patient p1 = new Patient("Suresh Reddy",   45, "O+",  "A2,A24,B7,B51,DR4,DR11",  OrganType.HEART,   9, yashoda.getId());
            p1.setStatus(PatientStatus.WAITING);
            p1.setAbhaId("ABHA-9812-4412-8801");
            patientRepo.save(p1);

            Patient p5 = new Patient("Ravi Kumar",     29, "AB+", "A1,A3,B7,B44,DR4,DR15",   OrganType.HEART,  10, aig.getId());
            p5.setStatus(PatientStatus.WAITING);
            p5.setAbhaId("ABHA-3341-7723-5509");
            patientRepo.save(p5);

            // KIDNEY patients — compatible with A+ organ (d2)
            Patient p3 = new Patient("Mohammed Irfan", 52, "A+",  "A1,A3,B8,B35,DR3,DR7",    OrganType.KIDNEY,  8, gandhi.getId());
            p3.setStatus(PatientStatus.WAITING);
            p3.setAbhaId("ABHA-6670-2298-1143");
            patientRepo.save(p3);

            Patient p2 = new Patient("Anita Kumari",   38, "AB+", "A1,A23,B7,B44,DR4,DR15",  OrganType.KIDNEY,  7, kims.getId());
            p2.setStatus(PatientStatus.WAITING);
            p2.setAbhaId("ABHA-1124-8856-7732");
            patientRepo.save(p2);

            // LIVER patient
            Patient p4 = new Patient("Lakshmi Devi",   61, "B+",  "A2,A28,B15,B44,DR4,DR13", OrganType.LIVER,   6, care.getId());
            p4.setStatus(PatientStatus.WAITING);
            p4.setAbhaId("ABHA-5587-3390-4418");
            patientRepo.save(p4);

            // ── 6. Seed sample Organs (AVAILABLE so sidebar shows them) ──────────
            // Harvested 1 hour ago — plenty of window left for all organ types
            LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
            Organ o1 = new Organ(OrganType.HEART,  "O+", oneHourAgo, d1.getId(), nims.getId());
            o1.setStatus(OrganStatus.AVAILABLE);
            organRepo.save(o1);

            Organ o2 = new Organ(OrganType.KIDNEY, "A+", oneHourAgo, d2.getId(), apollo.getId());
            o2.setStatus(OrganStatus.AVAILABLE);
            organRepo.save(o2);

            // ── 7. Seed sample Users (BCrypt-hashed passwords) ────────────────
            // Plain-text equivalents for dev login:
            //   Hospital staff : admin@nims.org       / nims123
            //   Driver         : driver@lifegraph.org / driver123
            userRepo.save(new User("admin@nims.org",
                    passwordEncoder.encode("nims123"),
                    "Dr. Ramesh (Admin)",
                    Role.HOSPITAL_STAFF, nims.getId()));

            userRepo.save(new User("driver@lifegraph.org",
                    passwordEncoder.encode("driver123"),
                    "Raj (Ambulance Unit 5)",
                    Role.DRIVER, null));

            log.info("Seed data complete: donors={}, patients={}, organs={}, users={}",
                     donorRepo.count(), patientRepo.count(), organRepo.count(), userRepo.count());
        };
    }

    private Hospital save(HospitalRepository repo, String name, String address,
                          double lat, double lng, List<String> organs) {
        return repo.save(new Hospital(name, address, lat, lng, organs));
    }
}
