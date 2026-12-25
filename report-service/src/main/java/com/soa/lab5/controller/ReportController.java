package com.soa.lab5.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soa.lab5.entity.OrderReport;
import com.soa.lab5.entity.ProductReport;
import com.soa.lab5.repository.OrderReportRepository;
import com.soa.lab5.repository.ProductReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/reports")
@CrossOrigin(origins = "*")
public class ReportController {

    private final OrderReportRepository orderReportRepository;
    private final ProductReportRepository productReportRepository;
    private final ObjectMapper objectMapper;

    public ReportController(
            OrderReportRepository orderReportRepository,
            ProductReportRepository productReportRepository,
            ObjectMapper objectMapper
    ) {
        this.orderReportRepository = orderReportRepository;
        this.productReportRepository = productReportRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/orders")
    public List<OrderReport> getAllOrderReports() {
        return orderReportRepository.findAll();
    }

    @GetMapping("/orders/{id}")
    public ResponseEntity<OrderReport> getOrderReportById(@PathVariable Long id) {
        return orderReportRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/orders")
    public ResponseEntity<OrderReport> createOrderReport(@RequestBody JsonNode body) {
        OrderReport report = new OrderReport();

        if (body.isArray()) {
            int totalSold = 0;
            double revenue = 0.0;
            double cost = 0.0;
            for (JsonNode item : body) {
                totalSold += getInt(item, "total_sold", "totalSold");
                revenue += getDouble(item, "revenue", "revenue");
                cost += getDouble(item, "cost", "cost");
            }
            report.setTotalSold(totalSold);
            report.setRevenue(revenue);
            report.setCost(cost);
        } else {
            report = objectMapper.convertValue(body, OrderReport.class);
            if (body.has("items") && body.get("items").isArray()) {
                int totalSold = 0;
                double revenue = 0.0;
                double cost = 0.0;
                for (JsonNode item : body.get("items")) {
                    totalSold += getInt(item, "total_sold", "totalSold");
                    revenue += getDouble(item, "revenue", "revenue");
                    cost += getDouble(item, "cost", "cost");
                }
                report.setTotalSold(totalSold);
                report.setRevenue(revenue);
                report.setCost(cost);
            }
        }

        double revenue = report.getRevenue() != null ? report.getRevenue() : 0.0;
        double cost = report.getCost() != null ? report.getCost() : 0.0;
        report.setRevenue(revenue);
        report.setCost(cost);
        report.setProfit(revenue - cost);

        return ResponseEntity.status(HttpStatus.CREATED).body(orderReportRepository.save(report));
    }

    @GetMapping("/products")
    public List<ProductReport> getAllProductReports() {
        return productReportRepository.findAll();
    }

    @GetMapping("/products/{id}")
    public ResponseEntity<ProductReport> getProductReportById(@PathVariable Long id) {
        return productReportRepository.findById(id)
                .or(() -> productReportRepository.findByProductId(id))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/products")
    public ResponseEntity<?> createProductReports(@RequestBody JsonNode body) {
        if (body.isArray()) {
            List<ProductReport> saved = new ArrayList<>();
            for (JsonNode node : body) {
                ProductReport req = objectMapper.convertValue(node, ProductReport.class);
                saved.add(upsertProductReport(req));
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        }

        ProductReport req = objectMapper.convertValue(body, ProductReport.class);
        return ResponseEntity.status(HttpStatus.CREATED).body(upsertProductReport(req));
    }

    private ProductReport upsertProductReport(ProductReport req) {
        int sold = req.getTotalSold() != null ? req.getTotalSold() : 0;
        double revenue = req.getRevenue() != null ? req.getRevenue() : 0.0;
        double cost = req.getCost() != null ? req.getCost() : 0.0;

        ProductReport report = req.getProductId() != null
                ? productReportRepository.findByProductId(req.getProductId()).orElse(new ProductReport())
                : new ProductReport();

        if (report.getId() == null) {
            report.setProductId(req.getProductId());
            report.setProductName(req.getProductName());
            report.setTotalSold(sold);
            report.setRevenue(revenue);
            report.setCost(cost);
        } else {
            if (req.getProductName() != null) {
                report.setProductName(req.getProductName());
            }
            report.setTotalSold(report.getTotalSold() + sold);
            report.setRevenue(report.getRevenue() + revenue);
            report.setCost(report.getCost() + cost);
        }

        report.setProfit(report.getRevenue() - report.getCost());
        return productReportRepository.save(report);
    }

    private int getInt(JsonNode node, String snakeKey, String camelKey) {
        if (node.has(snakeKey)) return node.get(snakeKey).asInt(0);
        if (node.has(camelKey)) return node.get(camelKey).asInt(0);
        return 0;
    }

    private double getDouble(JsonNode node, String snakeKey, String camelKey) {
        if (node.has(snakeKey)) return node.get(snakeKey).asDouble(0.0);
        if (node.has(camelKey)) return node.get(camelKey).asDouble(0.0);
        return 0.0;
    }
}
