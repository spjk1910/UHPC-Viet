package com.hv.uhpcviet.uhpcviet_backend.project.repository;

import com.hv.uhpcviet.uhpcviet_backend.project.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, String> {

    List<Project> findAllByOrderByProjectIdAsc();

    boolean existsByImageUrlAndProjectIdNot(String imageUrl, String projectId);
}
