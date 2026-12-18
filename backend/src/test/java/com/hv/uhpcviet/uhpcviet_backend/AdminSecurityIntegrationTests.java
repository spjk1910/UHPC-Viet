package com.hv.uhpcviet.uhpcviet_backend;

import com.hv.uhpcviet.uhpcviet_backend.content.image.entity.ContentImage;
import com.hv.uhpcviet.uhpcviet_backend.content.image.repository.ContentImageRepository;
import com.hv.uhpcviet.uhpcviet_backend.contact.repository.ContactInquiryRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminSecurityIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ContentImageRepository contentImageRepository;

    @Autowired
    private ContactInquiryRepository contactInquiryRepository;

    @Test
    void productReadsArePublicButAdminEndpointsRequireLogin() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void websiteImageCatalogIsPublicButAdminCatalogRequiresLogin() throws Exception {
        contentImageRepository.save(new ContentImage("test-site-slot", "Test website image"));

        mockMvc.perform(get("/api/content-images"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].imageKey").value("test-site-slot"))
                .andExpect(jsonPath("$[0].imageUrl").doesNotExist());

        mockMvc.perform(get("/api/admin/content-images"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/content-images").session(adminSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].imageKey").value("test-site-slot"));
    }

    @Test
    void validAdminLoginCreatesAnAuthenticatedSession() throws Exception {
        MockHttpSession session = adminSession();

        mockMvc.perform(get("/api/admin/products").session(session))
                .andExpect(status().isOk());
    }

    @Test
    void onlyAnAuthenticatedAdminCanCreateUpdateAndDeleteProducts() throws Exception {
        CsrfDetails csrf = csrfDetails();
        String initialProduct = productJson("Admin Product", "admin-test");
        mockMvc.perform(post("/api/products")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(initialProduct))
                .andExpect(status().isUnauthorized());

        MockHttpSession session = adminSession(csrf);
        mockMvc.perform(post("/api/products")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(initialProduct))
                .andExpect(status().isCreated());

        mockMvc.perform(put("/api/products/admin-test")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(productJson("Updated Admin Product", "admin-test-updated")))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/products/admin-test-updated")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token()))
                .andExpect(status().isNoContent());
    }

    @Test
    void onlyAnAuthenticatedAdminCanManageProjects() throws Exception {
        CsrfDetails csrf = csrfDetails();
        String project = projectJson("Managed Project", "managed-project");
        mockMvc.perform(post("/api/projects")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(project))
                .andExpect(status().isUnauthorized());

        MockHttpSession session = adminSession(csrf);
        mockMvc.perform(post("/api/projects")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(project))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/projects?locale=en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Managed Project"));

        mockMvc.perform(get("/api/admin/projects").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name.en").value("Managed Project"));

        mockMvc.perform(put("/api/projects/managed-project")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content(projectJson("Updated Project", "managed-project")))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/projects/managed-project")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token()))
                .andExpect(status().isNoContent());
    }

    @Test
    void publicContactInquiriesCanBeSubmittedAndAdminsCanManageThem() throws Exception {
        contactInquiryRepository.deleteAll();
        CsrfDetails csrf = csrfDetails();

        mockMvc.perform(post("/api/contact-inquiries")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Invalid Phone",
                                  "phone": "09123456789",
                                  "email": "customer@example.com",
                                  "message": "Please contact me."
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/contact-inquiries")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Invalid Email",
                                  "phone": "0900000000",
                                  "email": "not-an-email",
                                  "message": "Please contact me."
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/contact-inquiries")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Test Customer",
                                  "phone": "0900000000",
                                  "email": "customer@example.com",
                                  "message": "Please contact me.",
                                  "productName": "UHPC panel"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.read").value(false))
                .andExpect(jsonPath("$.email").value("customer@example.com"))
                .andExpect(jsonPath("$.productName").value("UHPC panel"));

        Long inquiryId = contactInquiryRepository.findAll().get(0).getId();
        mockMvc.perform(get("/api/admin/contact-inquiries"))
                .andExpect(status().isUnauthorized());

        MockHttpSession session = adminSession(csrf);
        mockMvc.perform(get("/api/admin/contact-inquiries").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(inquiryId))
                .andExpect(jsonPath("$[0].name").value("Test Customer"))
                .andExpect(jsonPath("$[0].email").value("customer@example.com"))
                .andExpect(jsonPath("$[0].read").value(false));

        mockMvc.perform(patch("/api/admin/contact-inquiries/{id}/read", inquiryId)
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content("""
                                {"read":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        mockMvc.perform(delete("/api/admin/contact-inquiries/{id}", inquiryId)
                        .session(session)
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/contact-inquiries").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void managedImagesArePubliclyRoutable() throws Exception {
        mockMvc.perform(get("/api/images/products/panel.jpg"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=31536000")));
        mockMvc.perform(get("/api/images/content/gigamall-shopping-center-giga.jpg"))
                .andExpect(status().isOk());
    }

    private MockHttpSession adminSession() throws Exception {
        return adminSession(csrfDetails());
    }

    private MockHttpSession adminSession(CsrfDetails csrf) throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/admin/auth/login")
                        .cookie(csrf.cookie())
                        .header("X-XSRF-TOKEN", csrf.token())
                        .contentType("application/json")
                        .content("""
                                {"username":"test-admin","password":"test-password"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) loginResult.getRequest().getSession(false);
    }

    private CsrfDetails csrfDetails() throws Exception {
        MvcResult csrfResult = mockMvc.perform(get("/api/admin/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        String token = csrfResult.getResponse().getContentAsString()
                .replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");
        return new CsrfDetails(csrfResult.getResponse().getCookie("XSRF-TOKEN"), token);
    }

    private String productJson(String name, String slug) {
        return """
                {
                  "productId": "admin-test",
                  "slug": "%s",
                  "productType": "other",
                  "productName": {"en": "%s", "vi": "Sản phẩm quản trị"},
                  "shortDescription": {"en": "Short", "vi": "Ngắn"},
                  "shortAdvantage": {"en": "Advantage", "vi": "Ưu điểm"},
                  "description": {"en": "Description", "vi": "Mô tả"},
                  "guide": {"en": "Guide", "vi": "Hướng dẫn"},
                  "imageUrl": null,
                  "multipleVariant": false,
                  "selectionName": null,
                  "models": []
                }
                """.formatted(slug, name);
    }

    private String projectJson(String name, String projectId) {
        return """
                {
                  "projectId": "%s",
                  "name": {"en": "%s", "vi": "Dự án quản trị"},
                  "location": {"en": "Location", "vi": "Địa điểm"},
                  "contractor": {"en": "Contractor", "vi": "Nhà thầu"},
                  "products": {"en": "Products", "vi": "Sản phẩm"},
                  "imageUrl": null
                }
                """.formatted(projectId, name);
    }

    private record CsrfDetails(Cookie cookie, String token) {
    }
}
