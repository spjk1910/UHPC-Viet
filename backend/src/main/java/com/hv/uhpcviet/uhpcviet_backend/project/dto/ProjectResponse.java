package com.hv.uhpcviet.uhpcviet_backend.project.dto;

public record ProjectResponse(
        String projectId,
        String name,
        String location,
        String contractor,
        String products,
        String imageUrl
) {
}
