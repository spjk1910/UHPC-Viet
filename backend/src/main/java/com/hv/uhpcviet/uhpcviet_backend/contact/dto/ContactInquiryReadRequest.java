package com.hv.uhpcviet.uhpcviet_backend.contact.dto;

import jakarta.validation.constraints.NotNull;

public record ContactInquiryReadRequest(@NotNull Boolean read) {
}
