package com.hv.uhpcviet.uhpcviet_backend.contact.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "contact_inquiries")
public class ContactInquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(length = 254)
    private String email;

    @Column(columnDefinition = "text")
    private String message;

    @Column(name = "product_name", length = 200)
    private String productName;

    @Column(name = "submitted_at", nullable = false, updatable = false)
    private Instant submittedAt;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    protected ContactInquiry() {
    }

    public ContactInquiry(String name, String phone, String email, String message, String productName) {
        this.name = name;
        this.phone = phone;
        this.email = email;
        this.message = message;
        this.productName = productName;
    }

    @PrePersist
    void setSubmittedAt() {
        if (submittedAt == null) {
            submittedAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getPhone() {
        return phone;
    }

    public String getEmail() {
        return email;
    }

    public String getMessage() {
        return message;
    }

    public String getProductName() {
        return productName;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public boolean isRead() {
        return read;
    }

    public void updateReadStatus(boolean read) {
        this.read = read;
    }
}
