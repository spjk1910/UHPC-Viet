package com.hv.uhpcviet.uhpcviet_backend.project.controller;

import com.hv.uhpcviet.uhpcviet_backend.project.dto.AdminProjectResponse;
import com.hv.uhpcviet.uhpcviet_backend.project.service.ProjectService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/projects")
public class AdminProjectController {

    private final ProjectService projectService;

    public AdminProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<AdminProjectResponse> getProjects() {
        return projectService.getAdminProjects();
    }
}
