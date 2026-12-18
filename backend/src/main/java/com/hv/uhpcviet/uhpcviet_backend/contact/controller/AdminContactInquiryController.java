package com.hv.uhpcviet.uhpcviet_backend.contact.controller;

import com.hv.uhpcviet.uhpcviet_backend.contact.dto.ContactInquiryReadRequest;
import com.hv.uhpcviet.uhpcviet_backend.contact.dto.ContactInquiryResponse;
import com.hv.uhpcviet.uhpcviet_backend.contact.service.ContactInquiryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/contact-inquiries")
public class AdminContactInquiryController {

    private final ContactInquiryService service;

    public AdminContactInquiryController(ContactInquiryService service) {
        this.service = service;
    }

    @GetMapping
    public List<ContactInquiryResponse> getAll() {
        return service.getAll();
    }

    @PatchMapping("/{id}/read")
    public ContactInquiryResponse updateReadStatus(
            @PathVariable Long id,
            @Valid @RequestBody ContactInquiryReadRequest request
    ) {
        return service.updateReadStatus(id, request.read());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
