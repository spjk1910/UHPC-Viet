package com.hv.uhpcviet.uhpcviet_backend.product.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductImageStorageServiceTest {

    @TempDir
    Path storageDirectory;

    private ProductImageStorageService storage;

    @BeforeEach
    void setUp() {
        storage = new ProductImageStorageService(storageDirectory.toString());
    }

    @Test
    void storesImagesInTheirNamedNamespaceUsingTheRecordId() {
        String objectName = "products/PROD_PANEL_01.webp";

        assertEquals(
                objectName,
                ProductImageStorageService.managedObjectName("/api/images/" + objectName));
    }

    @Test
    void storesContentImagesInTheirSeparateNamespace() {
        String objectName = "content/gigamall-shopping-center-giga.jpg";

        assertEquals(
                objectName,
                ProductImageStorageService.managedObjectName("/api/images/" + objectName));
    }

    @Test
    void leavesExternalImageUrlsUnchanged() {
        String imageUrl = "https://images.example.com/product.png";

        assertEquals(imageUrl, storage.toPublicImagePath(imageUrl));
    }

    @Test
    void storesImagesUnderTheRequestedFolderAndCanReadAndDeleteThem() throws Exception {
        byte[] imageBytes = {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
        };
        MockMultipartFile image = new MockMultipartFile(
                "file", "panel.png", "image/png", imageBytes);

        String imageUrl = storage.store(image, "products", "PROD_PANEL_01");
        Path storedImage = storageDirectory.resolve("products/PROD_PANEL_01.png");
        ByteArrayOutputStream response = new ByteArrayOutputStream();
        storage.copyImageTo("products/PROD_PANEL_01.png", response);

        assertEquals("/api/images/products/PROD_PANEL_01.png", imageUrl);
        assertTrue(Files.isRegularFile(storedImage));
        assertArrayEquals(imageBytes, response.toByteArray());

        storage.deleteIfManaged(imageUrl);

        assertFalse(Files.exists(storedImage));
    }

    @Test
    void changesThePublicUrlVersionWhenReplacingAnImageAtTheSamePath() {
        byte[] firstImageBytes = {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x01
        };
        byte[] replacementImageBytes = {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x02
        };
        String storedPath = storage.store(
                new MockMultipartFile("file", "panel.png", "image/png", firstImageBytes),
                "products",
                "PROD_PANEL_01");
        String firstPublicUrl = storage.toPublicImagePath(storedPath);

        storage.store(
                new MockMultipartFile("file", "panel.png", "image/png", replacementImageBytes),
                "products",
                "PROD_PANEL_01");

        String replacementPublicUrl = storage.toPublicImagePath(storedPath);
        assertNotEquals(firstPublicUrl, replacementPublicUrl);
        assertEquals(storedPath, storage.toStorageImagePath(replacementPublicUrl));
    }

    @Test
    void storesWebsiteImagesInTheContentFolder() throws Exception {
        byte[] imageBytes = {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
        };
        MockMultipartFile image = new MockMultipartFile(
                "file", "logo.png", "image/png", imageBytes);

        storage.store(image, "content", "site-logo");

        assertTrue(Files.isRegularFile(storageDirectory.resolve("content/site-logo.png")));
    }

    @Test
    void doesNotManageExternalOrMalformedImagePaths() {
        assertNull(ProductImageStorageService.managedObjectName(
                "https://images.example.com/product.png"));
        assertNull(ProductImageStorageService.managedObjectName(
                "/api/images/products/../image.webp"));
        assertNull(ProductImageStorageService.managedObjectName(
                "/api/images/content/name.gif"));
    }
}
