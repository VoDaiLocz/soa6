package com.soa.lab4.controller;

import com.soa.lab4.dto.OrderItemRequest;
import com.soa.lab4.entity.Order;
import com.soa.lab4.entity.OrderItem;
import com.soa.lab4.repository.OrderItemRepository;
import com.soa.lab4.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/order_items")
@CrossOrigin(origins = "*")
public class OrderItemController {

    private final OrderItemRepository orderItemRepository;
    private final OrderRepository orderRepository;

    public OrderItemController(OrderItemRepository orderItemRepository, OrderRepository orderRepository) {
        this.orderItemRepository = orderItemRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping
    public List<OrderItem> getAll() {
        return orderItemRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderItem> getById(@PathVariable Long id) {
        return orderItemRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody OrderItemRequest req) {
        Order order = orderRepository.findById(req.getOrderId()).orElse(null);
        if (order == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Đơn hàng không tồn tại");

        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setProductId(req.getProductId());
        item.setProductName(req.getProductName());
        item.setQuantity(req.getQuantity());
        item.setUnitPrice(req.getUnitPrice());
        item.setTotalPrice(req.getQuantity() * req.getUnitPrice());

        OrderItem saved = orderItemRepository.save(item);
        recalculateTotal(order);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody OrderItemRequest req) {
        OrderItem item = orderItemRepository.findById(id).orElse(null);
        if (item == null) return ResponseEntity.notFound().build();

        if (req.getProductName() != null) item.setProductName(req.getProductName());
        if (req.getQuantity() != null) item.setQuantity(req.getQuantity());
        if (req.getUnitPrice() != null) item.setUnitPrice(req.getUnitPrice());
        item.setTotalPrice(item.getQuantity() * item.getUnitPrice());

        OrderItem saved = orderItemRepository.save(item);
        recalculateTotal(item.getOrder());

        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        OrderItem item = orderItemRepository.findById(id).orElse(null);
        if (item == null) return ResponseEntity.notFound().build();

        Order order = item.getOrder();
        orderItemRepository.deleteById(id);
        recalculateTotal(order);

        return ResponseEntity.noContent().build();
    }

    private void recalculateTotal(Order order) {
        double total = orderItemRepository.findByOrderId(order.getId())
                .stream()
                .mapToDouble(OrderItem::getTotalPrice)
                .sum();
        order.setTotalAmount(total);
        orderRepository.save(order);
    }
}
