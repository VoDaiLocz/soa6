package com.soa.lab4.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

public class OrderItemRequest {

    @JsonAlias("order_id")
    private Long orderId;

    @JsonAlias("product_id")
    private Long productId;

    @JsonAlias("product_name")
    private String productName;

    private Integer quantity;

    @JsonAlias("unit_price")
    private Double unitPrice;

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public Double getUnitPrice() { return unitPrice; }
    public void setUnitPrice(Double unitPrice) { this.unitPrice = unitPrice; }
}
