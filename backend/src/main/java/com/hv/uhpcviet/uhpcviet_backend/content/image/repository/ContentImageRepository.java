package com.hv.uhpcviet.uhpcviet_backend.content.image.repository;

import com.hv.uhpcviet.uhpcviet_backend.content.image.entity.ContentImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContentImageRepository extends JpaRepository<ContentImage, String> {

    List<ContentImage> findAllByOrderByImageKeyAsc();
}
