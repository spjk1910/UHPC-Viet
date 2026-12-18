package com.hv.uhpcviet.uhpcviet_backend.project.dto;

import java.util.Map;

public record AdminProjectResponse(
        String projectId,
        Map<String, Object> name,
        Map<String, Object> location,
        Map<String, Object> contractor,
        Map<String, Object> products,
        String imageUrl
) {
}
