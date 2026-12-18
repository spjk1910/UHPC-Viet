package com.hv.uhpcviet.uhpcviet_backend.contact.controller;

import com.hv.uhpcviet.uhpcviet_backend.contact.dto.ContactInquiryResponse;
import com.hv.uhpcviet.uhpcviet_backend.contact.dto.CreateContactInquiryRequest;
import com.hv.uhpcviet.uhpcviet_backend.contact.service.ContactInquiryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contact-inquiries")
public class ContactInquiryController {

    private final ContactInquiryService service;

    public ContactInquiryController(ContactInquiryService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContactInquiryResponse create(@Valid @RequestBody CreateContactInquiryRequest request) {
        return service.create(request);
    }
}
