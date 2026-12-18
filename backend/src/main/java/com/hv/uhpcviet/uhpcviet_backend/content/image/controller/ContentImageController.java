package com.hv.uhpcviet.uhpcviet_backend.content.image.controller;

import com.hv.uhpcviet.uhpcviet_backend.content.image.dto.ContentImageResponse;
import com.hv.uhpcviet.uhpcviet_backend.content.image.service.ContentImageService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/content-images")
public class ContentImageController {

    private final ContentImageService contentImageService;

    public ContentImageController(ContentImageService contentImageService) {
        this.contentImageService = contentImageService;
    }

    @GetMapping
    public List<ContentImageResponse> getContentImages() {
        return contentImageService.getContentImages();
    }
}
