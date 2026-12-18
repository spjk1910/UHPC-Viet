package com.hv.uhpcviet.uhpcviet_backend.contact.repository;

import com.hv.uhpcviet.uhpcviet_backend.contact.entity.ContactInquiry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContactInquiryRepository extends JpaRepository<ContactInquiry, Long> {

    List<ContactInquiry> findAllByOrderBySubmittedAtDescIdDesc();
}
