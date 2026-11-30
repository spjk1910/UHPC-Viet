package com.hv.uhpcviet.uhpcviet_backend.product.repository;

import com.hv.uhpcviet.uhpcviet_backend.product.entity.Product;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, String> {

    @EntityGraph(attributePaths = "models")
    List<Product> findAllByOrderByProductIdAsc();

    Page<Product> findAllByOrderByProductIdAsc(Pageable pageable);

    @EntityGraph(attributePaths = "models")
    @Query("select distinct p from Product p where p.productId in :productIds")
    List<Product> findAllWithModelsByProductIdIn(@Param("productIds") Collection<String> productIds);

    @EntityGraph(attributePaths = "models")
    Optional<Product> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndProductIdNot(String slug, String productId);

    boolean existsByImageUrlAndProductIdNot(String imageUrl, String productId);
}
