package com.hv.uhpcviet.uhpcviet_backend.contact.service;

import com.hv.uhpcviet.uhpcviet_backend.contact.dto.ContactInquiryResponse;
import com.hv.uhpcviet.uhpcviet_backend.contact.dto.CreateContactInquiryRequest;
import com.hv.uhpcviet.uhpcviet_backend.contact.entity.ContactInquiry;
import com.hv.uhpcviet.uhpcviet_backend.contact.repository.ContactInquiryRepository;
import com.hv.uhpcviet.uhpcviet_backend.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ContactInquiryService {

    private final ContactInquiryRepository repository;

    public ContactInquiryService(ContactInquiryRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public ContactInquiryResponse create(CreateContactInquiryRequest request) {
        ContactInquiry inquiry = new ContactInquiry(
                request.name().trim(),
                request.phone().trim(),
                request.email().trim(),
                trimToNull(request.message()),
                trimToNull(request.productName()));
        return ContactInquiryResponse.from(repository.save(inquiry));
    }

    @Transactional(readOnly = true)
    public List<ContactInquiryResponse> getAll() {
        return repository.findAllByOrderBySubmittedAtDescIdDesc().stream()
                .map(ContactInquiryResponse::from)
                .toList();
    }

    @Transactional
    public ContactInquiryResponse updateReadStatus(Long id, boolean read) {
        ContactInquiry inquiry = findById(id);
        inquiry.updateReadStatus(read);
        return ContactInquiryResponse.from(repository.save(inquiry));
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private ContactInquiry findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Contact inquiry not found: " + id));
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
