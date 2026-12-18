package com.hv.uhpcviet.uhpcviet_backend.contact.dto;

import com.hv.uhpcviet.uhpcviet_backend.contact.entity.ContactInquiry;

import java.time.Instant;

public record ContactInquiryResponse(
        Long id,
        String name,
        String phone,
        String email,
        String message,
        String productName,
        Instant submittedAt,
        boolean read
) {
    public static ContactInquiryResponse from(ContactInquiry inquiry) {
        return new ContactInquiryResponse(
                inquiry.getId(),
                inquiry.getName(),
                inquiry.getPhone(),
                inquiry.getEmail(),
                inquiry.getMessage(),
                inquiry.getProductName(),
                inquiry.getSubmittedAt(),
                inquiry.isRead());
    }
}
