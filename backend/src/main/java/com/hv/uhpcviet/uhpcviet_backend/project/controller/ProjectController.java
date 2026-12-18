package com.hv.uhpcviet.uhpcviet_backend.project.controller;

import com.hv.uhpcviet.uhpcviet_backend.project.dto.ProjectCreateRequest;
import com.hv.uhpcviet.uhpcviet_backend.project.dto.ProjectResponse;
import com.hv.uhpcviet.uhpcviet_backend.project.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<ProjectResponse> getProjects(
            @RequestParam(defaultValue = "en") String locale
    ) {
        return projectService.getProjects(locale);
    }

    @PostMapping
    public ResponseEntity<ProjectResponse> createProject(
            @Valid @RequestBody ProjectCreateRequest project,
            @RequestParam(defaultValue = "en") String locale
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectService.createProject(project, locale));
    }

    @PutMapping("/{projectId}")
    public ProjectResponse updateProject(
            @PathVariable String projectId,
            @Valid @RequestBody ProjectCreateRequest project,
            @RequestParam(defaultValue = "en") String locale
    ) {
        return projectService.updateProject(projectId, project, locale);
    }

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProject(@PathVariable String projectId) {
        projectService.deleteProject(projectId);
    }

    @PostMapping(
            value = "/{projectId}/image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ProjectResponse uploadProjectImage(
            @PathVariable String projectId,
            @RequestPart("file") MultipartFile image,
            @RequestParam(defaultValue = "en") String locale
    ) {
        return projectService.uploadProjectImage(projectId, image, locale);
    }
}
