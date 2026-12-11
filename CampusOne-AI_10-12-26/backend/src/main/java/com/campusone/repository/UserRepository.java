package com.campusone.repository;

import com.campusone.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    @org.springframework.data.jpa.repository.Query("select u from User u left join fetch u.department where u.email = :email")
    Optional<User> findByEmailWithDepartment(@org.springframework.data.repository.query.Param("email") String email);

    @org.springframework.data.jpa.repository.Query("select u from User u left join fetch u.department where u.id = :id")
    Optional<User> findByIdWithDepartment(@org.springframework.data.repository.query.Param("id") Long id);

    boolean existsByEmail(String email);

    long countByRole(com.campusone.entity.Role role);

    long countByRoleAndAccountStatus(com.campusone.entity.Role role, com.campusone.entity.AccountStatus status);

    long countByAccountStatus(com.campusone.entity.AccountStatus status);

    long countByDepartmentId(Long departmentId);

    long countByDepartmentIdIsNull();

    @org.springframework.data.jpa.repository.Query("select count(u) from User u where u.createdAt >= :since")
    long countCreatedSince(@org.springframework.data.repository.query.Param("since") java.time.Instant since);

    List<User> findTop10ByOrderByCreatedAtDesc();

    Page<User> findByDepartmentId(Long departmentId, Pageable pageable);

    List<User> findByRoleAndDepartmentIdOrderByName(com.campusone.entity.Role role, Long departmentId);
}
