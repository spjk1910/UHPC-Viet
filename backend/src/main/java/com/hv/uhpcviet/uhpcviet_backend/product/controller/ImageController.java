package com.hv.uhpcviet.uhpcviet_backend.product.controller;

import com.hv.uhpcviet.uhpcviet_backend.product.service.ProductImageStorageService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.concurrent.TimeUnit;

@RestController
public class ImageController {

    private final ProductImageStorageService imageStorageService;

    public ImageController(ProductImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }

    @GetMapping("/api/images/{namespace}/{*objectName}")
    public ResponseEntity<StreamingResponseBody> getImage(
            @PathVariable String namespace,
            @PathVariable String objectName
    ) {
        String storageObjectName = namespace + objectName;
        MediaType contentType = MediaType.parseMediaType(
                imageStorageService.getImageContentType(storageObjectName));
        StreamingResponseBody image = outputStream ->
                imageStorageService.copyImageTo(storageObjectName, outputStream);

        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic())
                .body(image);
    }
}
