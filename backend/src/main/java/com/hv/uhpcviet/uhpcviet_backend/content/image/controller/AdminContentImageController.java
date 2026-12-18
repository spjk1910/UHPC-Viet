package com.hv.uhpcviet.uhpcviet_backend.content.image.controller;

import com.hv.uhpcviet.uhpcviet_backend.content.image.dto.ContentImageResponse;
import com.hv.uhpcviet.uhpcviet_backend.content.image.service.ContentImageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/content-images")
public class AdminContentImageController {

    private final ContentImageService contentImageService;

    public AdminContentImageController(ContentImageService contentImageService) {
        this.contentImageService = contentImageService;
    }

    @GetMapping
    public List<ContentImageResponse> getContentImages() {
        return contentImageService.getContentImages();
    }

    @PostMapping(value = "/{imageKey}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ContentImageResponse uploadImage(
            @PathVariable String imageKey,
            @RequestParam("file") MultipartFile image
    ) {
        return contentImageService.uploadImage(imageKey, image);
    }

    @DeleteMapping("/{imageKey}/image")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteImage(@PathVariable String imageKey) {
        contentImageService.deleteImage(imageKey);
    }
}
