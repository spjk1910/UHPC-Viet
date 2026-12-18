package com.hv.uhpcviet.uhpcviet_backend.content.image.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "content_images")
public class ContentImage {

    @Id
    @Column(name = "image_key", length = 100)
    private String imageKey;

    @Column(name = "display_name", nullable = false, length = 255)
    private String displayName;

    @Column(name = "image_url")
    private String imageUrl;

    protected ContentImage() {
    }

    public ContentImage(String imageKey, String displayName) {
        this.imageKey = imageKey;
        this.displayName = displayName;
    }

    public String getImageKey() {
        return imageKey;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
