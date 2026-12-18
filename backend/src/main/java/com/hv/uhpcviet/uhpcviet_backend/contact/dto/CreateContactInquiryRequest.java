package com.hv.uhpcviet.uhpcviet_backend.contact.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateContactInquiryRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Pattern(regexp = "^0[0-9]{9}$") String phone,
        @NotBlank @Email @Size(max = 254) String email,
        @Size(max = 5000) String message,
        @Size(max = 200) String productName
) {
}
