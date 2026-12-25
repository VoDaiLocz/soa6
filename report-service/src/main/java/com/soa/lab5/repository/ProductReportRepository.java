package com.soa.lab5.repository;

import com.soa.lab5.entity.ProductReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProductReportRepository extends JpaRepository<ProductReport, Long> {
    Optional<ProductReport> findByProductId(Long productId);
}
