package com.hv.uhpcviet.uhpcviet_backend.project.service;

import com.hv.uhpcviet.uhpcviet_backend.exception.BadRequestException;
import com.hv.uhpcviet.uhpcviet_backend.exception.ResourceConflictException;
import com.hv.uhpcviet.uhpcviet_backend.exception.ResourceNotFoundException;
import com.hv.uhpcviet.uhpcviet_backend.product.service.LocaleValidator;
import com.hv.uhpcviet.uhpcviet_backend.product.service.ProductImageStorageService;
import com.hv.uhpcviet.uhpcviet_backend.project.dto.AdminProjectResponse;
import com.hv.uhpcviet.uhpcviet_backend.project.dto.ProjectCreateRequest;
import com.hv.uhpcviet.uhpcviet_backend.project.dto.ProjectResponse;
import com.hv.uhpcviet.uhpcviet_backend.project.entity.Project;
import com.hv.uhpcviet.uhpcviet_backend.project.repository.ProjectRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@Service
public class ProjectService {

    private static final Logger logger = LoggerFactory.getLogger(ProjectService.class);
    private static final String PROJECT_ID_PATTERN = "[A-Za-z0-9_-]{1,100}";

    private final ProjectRepository projectRepository;
    private final ProductImageStorageService imageStorageService;

    public ProjectService(
            ProjectRepository projectRepository,
            ProductImageStorageService imageStorageService
    ) {
        this.projectRepository = projectRepository;
        this.imageStorageService = imageStorageService;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjects(String locale) {
        String validatedLocale = LocaleValidator.validate(locale);
        return projectRepository.findAllByOrderByProjectIdAsc().stream()
                .map(project -> mapToResponse(project, validatedLocale))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminProjectResponse> getAdminProjects() {
        return projectRepository.findAllByOrderByProjectIdAsc().stream()
                .map(this::mapToAdminResponse)
                .toList();
    }

    @Transactional
    public ProjectResponse createProject(ProjectCreateRequest request, String locale) {
        String validatedLocale = LocaleValidator.validate(locale);
        validateRequest(request);
        if (projectRepository.existsById(request.projectId())) {
            throw new ResourceConflictException("Project ID already exists");
        }

        Project project = new Project(
                request.projectId(),
                request.name(),
                request.location(),
                request.contractor(),
                request.products(),
                imageStorageService.toStorageImagePath(request.imageUrl()));
        return mapToResponse(projectRepository.save(project), validatedLocale);
    }

    @Transactional
    public ProjectResponse updateProject(
            String projectId,
            ProjectCreateRequest request,
            String locale
    ) {
        String validatedLocale = LocaleValidator.validate(locale);
        validateRequest(request);
        Project project = findProject(projectId);
        if (!project.getProjectId().equals(request.projectId())) {
            throw new BadRequestException("projectId cannot be changed");
        }

        String previousImageUrl = project.getImageUrl();
        project.update(
                request.name(),
                request.location(),
                request.contractor(),
                request.products(),
                imageStorageService.toStorageImagePath(request.imageUrl()));
        Project updated = projectRepository.save(project);
        if (!Objects.equals(previousImageUrl, updated.getImageUrl())) {
            scheduleImageCleanup(previousImageUrl, updated.getProjectId());
        }
        return mapToResponse(updated, validatedLocale);
    }

    @Transactional
    public ProjectResponse uploadProjectImage(
            String projectId,
            MultipartFile image,
            String locale
    ) {
        String validatedLocale = LocaleValidator.validate(locale);
        Project project = findProject(projectId);
        String previousImageUrl = project.getImageUrl();
        String imageUrl = imageStorageService.store(
                image, "content", contentImageName(project));
        project.setImageUrl(imageUrl);
        Project updated = projectRepository.save(project);
        if (!Objects.equals(previousImageUrl, imageUrl)) {
            scheduleImageReplacementCleanup(previousImageUrl, imageUrl, projectId);
        }
        return mapToResponse(updated, validatedLocale);
    }

    @Transactional
    public void deleteProject(String projectId) {
        Project project = findProject(projectId);
        projectRepository.delete(project);
        scheduleImageCleanup(project.getImageUrl(), projectId);
    }

    private Project findProject(String projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    static String contentImageName(Project project) {
        Object localizedName = project.getName().get("en");
        String name = localizedName == null ? "" : localizedName.toString();
        if (name.isBlank()) {
            localizedName = project.getName().get("vi");
            name = localizedName == null ? "" : localizedName.toString();
        }
        String readableName = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace("đ", "d")
                .replace("Đ", "D")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        String titleSlug = readableName.isBlank() ? "content" : readableName;
        int maxTitleLength = 249 - project.getProjectId().length();
        if (titleSlug.length() > maxTitleLength) {
            titleSlug = titleSlug.substring(0, maxTitleLength).replaceAll("-+$", "");
        }
        if (titleSlug.isBlank()) {
            titleSlug = "content";
        }
        return titleSlug + "-" + project.getProjectId();
    }

    private void validateRequest(ProjectCreateRequest request) {
        if (!request.projectId().matches(PROJECT_ID_PATTERN)) {
            throw new BadRequestException(
                    "Project ID may only contain letters, numbers, underscores, and hyphens");
        }
        requireLocalizedObject(request.name(), "name");
        requireLocalizedObject(request.location(), "location");
        requireLocalizedObject(request.contractor(), "contractor");
        requireLocalizedObject(request.products(), "products");
    }

    private void requireLocalizedObject(Map<String, Object> value, String fieldName) {
        if (!value.containsKey("en") || !value.containsKey("vi")) {
            throw new BadRequestException(
                    fieldName + " must contain both 'en' and 'vi' values");
        }
        for (String locale : List.of("en", "vi")) {
            if (!(value.get(locale) instanceof String)) {
                throw new BadRequestException(fieldName + "." + locale + " must be a string");
            }
        }
    }

    private void scheduleImageCleanup(String imageUrl, String projectId) {
        if (imageUrl == null
                || projectRepository.existsByImageUrlAndProjectIdNot(imageUrl, projectId)) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    imageStorageService.deleteIfManaged(imageUrl);
                } catch (IllegalStateException exception) {
                    logger.error("Could not clean up stored image for project {}", projectId, exception);
                }
            }
        });
    }

    private void scheduleImageReplacementCleanup(
            String previousImageUrl,
            String newImageUrl,
            String projectId
    ) {
        boolean previousImageIsShared = previousImageUrl != null
                && projectRepository.existsByImageUrlAndProjectIdNot(previousImageUrl, projectId);

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                if (previousImageUrl != null
                        && !previousImageIsShared
                        && !Objects.equals(previousImageUrl, newImageUrl)) {
                    cleanupImage(previousImageUrl, projectId);
                }
            }

            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK
                        && !Objects.equals(previousImageUrl, newImageUrl)) {
                    cleanupImage(newImageUrl, projectId);
                }
            }
        });
    }

    private void cleanupImage(String imageUrl, String projectId) {
        try {
            imageStorageService.deleteIfManaged(imageUrl);
        } catch (IllegalStateException exception) {
            logger.error("Could not clean up stored image for project {}", projectId, exception);
        }
    }

    private AdminProjectResponse mapToAdminResponse(Project project) {
        return new AdminProjectResponse(
                project.getProjectId(),
                project.getName(),
                project.getLocation(),
                project.getContractor(),
                project.getProducts(),
                imageStorageService.toPublicImagePath(project.getImageUrl()));
    }

    private ProjectResponse mapToResponse(Project project, String locale) {
        return new ProjectResponse(
                project.getProjectId(),
                localizedValue(project.getName(), locale),
                localizedValue(project.getLocation(), locale),
                localizedValue(project.getContractor(), locale),
                localizedValue(project.getProducts(), locale),
                imageStorageService.toPublicImagePath(project.getImageUrl()));
    }

    private String localizedValue(Map<String, Object> values, String locale) {
        Object value = values.getOrDefault(locale, values.get("vi"));
        return value == null ? null : String.valueOf(value);
    }
}
