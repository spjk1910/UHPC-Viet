package com.hv.uhpcviet.uhpcviet_backend.content.image.service;

import com.hv.uhpcviet.uhpcviet_backend.content.image.dto.ContentImageResponse;
import com.hv.uhpcviet.uhpcviet_backend.content.image.entity.ContentImage;
import com.hv.uhpcviet.uhpcviet_backend.content.image.repository.ContentImageRepository;
import com.hv.uhpcviet.uhpcviet_backend.exception.ResourceNotFoundException;
import com.hv.uhpcviet.uhpcviet_backend.product.service.ProductImageStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Objects;

@Service
public class ContentImageService {

    private static final Logger logger = LoggerFactory.getLogger(ContentImageService.class);

    private final ContentImageRepository contentImageRepository;
    private final ProductImageStorageService imageStorageService;

    public ContentImageService(
            ContentImageRepository contentImageRepository,
            ProductImageStorageService imageStorageService
    ) {
        this.contentImageRepository = contentImageRepository;
        this.imageStorageService = imageStorageService;
    }

    @Transactional(readOnly = true)
    public List<ContentImageResponse> getContentImages() {
        return contentImageRepository.findAllByOrderByImageKeyAsc().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public ContentImageResponse uploadImage(String imageKey, MultipartFile image) {
        ContentImage contentImage = findImage(imageKey);
        String previousImageUrl = contentImage.getImageUrl();
        String newImageUrl = imageStorageService.store(image, "content", imageKey);
        contentImage.setImageUrl(newImageUrl);
        ContentImage updated = contentImageRepository.save(contentImage);
        if (!Objects.equals(previousImageUrl, newImageUrl)) {
            scheduleImageReplacementCleanup(previousImageUrl, newImageUrl, imageKey);
        }
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteImage(String imageKey) {
        ContentImage contentImage = findImage(imageKey);
        String previousImageUrl = contentImage.getImageUrl();
        contentImage.setImageUrl(null);
        contentImageRepository.save(contentImage);
        scheduleImageCleanup(previousImageUrl, imageKey);
    }

    private ContentImage findImage(String imageKey) {
        return contentImageRepository.findById(imageKey)
                .orElseThrow(() -> new ResourceNotFoundException("Content image not found"));
    }

    private void scheduleImageReplacementCleanup(
            String previousImageUrl,
            String newImageUrl,
            String imageKey
    ) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                if (previousImageUrl != null && !Objects.equals(previousImageUrl, newImageUrl)) {
                    cleanupImage(previousImageUrl, imageKey);
                }
            }

            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK
                        && !Objects.equals(previousImageUrl, newImageUrl)) {
                    cleanupImage(newImageUrl, imageKey);
                }
            }
        });
    }

    private void scheduleImageCleanup(String imageUrl, String imageKey) {
        if (imageUrl == null) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                cleanupImage(imageUrl, imageKey);
            }
        });
    }

    private void cleanupImage(String imageUrl, String imageKey) {
        try {
            imageStorageService.deleteIfManaged(imageUrl);
        } catch (IllegalStateException exception) {
            logger.error("Could not clean up stored website image {}", imageKey, exception);
        }
    }

    private ContentImageResponse mapToResponse(ContentImage contentImage) {
        return new ContentImageResponse(
                contentImage.getImageKey(),
                contentImage.getDisplayName(),
                imageStorageService.toPublicImagePath(contentImage.getImageUrl()));
    }
}
