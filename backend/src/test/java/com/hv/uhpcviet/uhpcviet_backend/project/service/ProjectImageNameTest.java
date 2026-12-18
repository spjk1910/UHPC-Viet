package com.hv.uhpcviet.uhpcviet_backend.project.service;

import com.hv.uhpcviet.uhpcviet_backend.project.entity.Project;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ProjectImageNameTest {

    @Test
    void createsReadableUniqueImageNamesFromTheEnglishContentName() {
        Project project = new Project(
                "giga",
                Map.of("en", "Gigamall Shopping Center", "vi", "Trung tâm thương mại"),
                Map.of("en", "Location", "vi", "Địa điểm"),
                Map.of("en", "Contractor", "vi", "Nhà thầu"),
                Map.of("en", "Products", "vi", "Sản phẩm"),
                null);

        assertEquals("gigamall-shopping-center-giga", ProjectService.contentImageName(project));
    }

    @Test
    void fallsBackToVietnameseContentNameWhenEnglishNameIsBlank() {
        Project project = new Project(
                "sample-project",
                Map.of("en", " ", "vi", "Công trình mới"),
                Map.of("en", "Location", "vi", "Địa điểm"),
                Map.of("en", "Contractor", "vi", "Nhà thầu"),
                Map.of("en", "Products", "vi", "Sản phẩm"),
                null);

        assertEquals("cong-trinh-moi-sample-project", ProjectService.contentImageName(project));
    }

    @Test
    void keepsGeneratedImageNamesWithinTheFilesystemFilenameLimit() {
        Project project = new Project(
                "sample-project",
                Map.of("en", "a".repeat(300), "vi", "Tên dự án"),
                Map.of("en", "Location", "vi", "Địa điểm"),
                Map.of("en", "Contractor", "vi", "Nhà thầu"),
                Map.of("en", "Products", "vi", "Sản phẩm"),
                null);

        assertEquals(250, ProjectService.contentImageName(project).length());
    }
}
