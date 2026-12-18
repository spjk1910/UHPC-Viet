package com.hv.uhpcviet.uhpcviet_backend.project.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "projects")
public class Project {

    @Id
    @Column(name = "project_id", length = 100)
    private String projectId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> name;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> location;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> contractor;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> products;

    @Column(name = "image_url")
    private String imageUrl;

    protected Project() {
    }

    public Project(
            String projectId,
            Map<String, Object> name,
            Map<String, Object> location,
            Map<String, Object> contractor,
            Map<String, Object> products,
            String imageUrl
    ) {
        this.projectId = projectId;
        this.name = name;
        this.location = location;
        this.contractor = contractor;
        this.products = products;
        this.imageUrl = imageUrl;
    }

    public String getProjectId() {
        return projectId;
    }

    public Map<String, Object> getName() {
        return name;
    }

    public Map<String, Object> getLocation() {
        return location;
    }

    public Map<String, Object> getContractor() {
        return contractor;
    }

    public Map<String, Object> getProducts() {
        return products;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void update(
            Map<String, Object> name,
            Map<String, Object> location,
            Map<String, Object> contractor,
            Map<String, Object> products,
            String imageUrl
    ) {
        this.name = name;
        this.location = location;
        this.contractor = contractor;
        this.products = products;
        this.imageUrl = imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
