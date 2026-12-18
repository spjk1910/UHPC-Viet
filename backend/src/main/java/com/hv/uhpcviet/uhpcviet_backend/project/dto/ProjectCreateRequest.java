package com.hv.uhpcviet.uhpcviet_backend.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record ProjectCreateRequest(
        @NotBlank @Size(max = 100) String projectId,
        @NotNull Map<String, Object> name,
        @NotNull Map<String, Object> location,
        @NotNull Map<String, Object> contractor,
        @NotNull Map<String, Object> products,
        String imageUrl
) {
}
