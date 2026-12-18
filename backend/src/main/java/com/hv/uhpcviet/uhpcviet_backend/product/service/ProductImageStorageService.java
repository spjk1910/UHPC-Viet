package com.hv.uhpcviet.uhpcviet_backend.product.service;

import com.hv.uhpcviet.uhpcviet_backend.exception.BadRequestException;
import com.hv.uhpcviet.uhpcviet_backend.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;

@Service
public class ProductImageStorageService {

    private static final long MAX_IMAGE_SIZE_BYTES = 10L * 1024 * 1024;
    private static final String MANAGED_IMAGE_PATH = "/api/images/";
    private static final String IMAGE_ID_PATTERN = "[A-Za-z0-9_-]{1,250}";

    private final Path storageDirectory;

    public ProductImageStorageService(
            @Value("${image.storage-directory:./web_image}") String storageDirectory
    ) {
        this.storageDirectory = Path.of(storageDirectory).toAbsolutePath().normalize();
    }

    public String store(MultipartFile image, String namespace, String imageId) {
        if (image == null || image.isEmpty()) {
            throw new BadRequestException("Image file is required");
        }
        if (image.getSize() > MAX_IMAGE_SIZE_BYTES) {
            throw new BadRequestException("Image must not exceed 10 MB");
        }
        if (!"products".equals(namespace) && !"content".equals(namespace)) {
            throw new BadRequestException("Invalid image namespace");
        }
        if (imageId == null || !imageId.matches(IMAGE_ID_PATTERN)) {
            throw new BadRequestException("Image ID may only contain letters, numbers, underscores, and hyphens");
        }

        try {
            byte[] imageBytes = image.getBytes();
            String extension = getImageExtension(image.getContentType(), imageBytes);
            String objectName = namespace + "/" + imageId + extension;
            Path imagePath = filePath(objectName);
            Files.createDirectories(imagePath.getParent());
            FileTime previousModifiedTime = null;
            try {
                previousModifiedTime = Files.getLastModifiedTime(imagePath);
            } catch (NoSuchFileException ignored) {
                // This is a new image path.
            }
            Files.write(imagePath, imageBytes);
            if (previousModifiedTime != null
                    && Files.getLastModifiedTime(imagePath).toMillis()
                    <= previousModifiedTime.toMillis()) {
                Files.setLastModifiedTime(
                        imagePath, FileTime.fromMillis(previousModifiedTime.toMillis() + 1));
            }

            return MANAGED_IMAGE_PATH + objectName;
        } catch (BadRequestException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to store managed image on disk", exception);
        }
    }

    public String toPublicImagePath(String imageUrl) {
        String objectName = managedObjectName(imageUrl);
        if (objectName == null) {
            return imageUrl;
        }

        String publicPath = MANAGED_IMAGE_PATH + objectName;
        try {
            return publicPath + "?v=" + Files.getLastModifiedTime(filePath(objectName)).toMillis();
        } catch (NoSuchFileException exception) {
            return publicPath;
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to read image metadata from disk", exception);
        }
    }

    public String toStorageImagePath(String imageUrl) {
        String objectName = managedObjectName(imageUrl);
        return objectName == null ? imageUrl : MANAGED_IMAGE_PATH + objectName;
    }

    public String getImageContentType(String objectName) {
        if (!isValidObjectName(objectName)) {
            throw new ResourceNotFoundException("Image not found");
        }

        if (objectName.endsWith(".jpg")) {
            return "image/jpeg";
        }
        if (objectName.endsWith(".png")) {
            return "image/png";
        }
        return "image/webp";
    }

    public void copyImageTo(String objectName, OutputStream outputStream) {
        if (!isValidObjectName(objectName)) {
            throw new ResourceNotFoundException("Image not found");
        }

        try (InputStream image = Files.newInputStream(filePath(objectName))) {
            image.transferTo(outputStream);
        } catch (NoSuchFileException exception) {
            throw new ResourceNotFoundException("Image not found");
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to read image from disk", exception);
        }
    }

    public void deleteIfManaged(String imageUrl) {
        String objectName = managedObjectName(imageUrl);
        if (objectName == null) {
            return;
        }

        try {
            Files.deleteIfExists(filePath(objectName));
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to delete image from disk", exception);
        }
    }

    private Path filePath(String objectName) {
        if (!isValidObjectName(objectName)) {
            throw new ResourceNotFoundException("Image not found");
        }
        Path imagePath = storageDirectory.resolve(objectName).normalize();
        if (!imagePath.startsWith(storageDirectory)) {
            throw new ResourceNotFoundException("Image not found");
        }
        return imagePath;
    }

    static String managedObjectName(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }

        if (!imageUrl.startsWith(MANAGED_IMAGE_PATH)) {
            return null;
        }

        String objectName = imageUrl.substring(MANAGED_IMAGE_PATH.length());
        int queryIndex = objectName.indexOf('?');
        int fragmentIndex = objectName.indexOf('#');
        int suffixIndex = queryIndex < 0
                ? fragmentIndex
                : fragmentIndex < 0 ? queryIndex : Math.min(queryIndex, fragmentIndex);
        if (suffixIndex >= 0) {
            objectName = objectName.substring(0, suffixIndex);
        }
        return isValidObjectName(objectName) ? objectName : null;
    }

    private static boolean isValidObjectName(String objectName) {
        if (objectName == null || objectName.isBlank()) {
            return false;
        }

        int extensionIndex = objectName.lastIndexOf('.');
        if (extensionIndex < 0 || objectName.indexOf('/', extensionIndex) >= 0
                || objectName.indexOf('\\', extensionIndex) >= 0) {
            return false;
        }

        String extension = objectName.substring(extensionIndex);
        if (!extension.equals(".jpg") && !extension.equals(".png") && !extension.equals(".webp")) {
            return false;
        }

        String baseName = objectName.substring(0, extensionIndex);
        return baseName.matches("(products|content)/" + IMAGE_ID_PATTERN);
    }

    private String getImageExtension(String contentType, byte[] bytes) {
        if ("image/jpeg".equalsIgnoreCase(contentType)
                && hasPrefix(bytes, 0xFF, 0xD8, 0xFF)) {
            return ".jpg";
        }
        if ("image/png".equalsIgnoreCase(contentType)
                && hasPrefix(bytes, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return ".png";
        }
        if ("image/webp".equalsIgnoreCase(contentType)
                && hasAsciiAt(bytes, 0, "RIFF")
                && hasAsciiAt(bytes, 8, "WEBP")) {
            return ".webp";
        }
        throw new BadRequestException("Only JPEG, PNG, and WebP images are supported");
    }

    private boolean hasPrefix(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) {
            return false;
        }
        for (int index = 0; index < signature.length; index++) {
            if ((bytes[index] & 0xFF) != signature[index]) {
                return false;
            }
        }
        return true;
    }

    private boolean hasAsciiAt(byte[] bytes, int offset, String value) {
        if (bytes.length < offset + value.length()) {
            return false;
        }
        for (int index = 0; index < value.length(); index++) {
            if (bytes[offset + index] != value.charAt(index)) {
                return false;
            }
        }
        return true;
    }
}
