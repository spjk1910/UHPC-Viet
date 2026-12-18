CREATE TYPE product_type AS ENUM (
    'SPACER',
    'PANEL',
    'FURNITURE',
    'OTHER',
    'CONCRETE_MATERIAL'
);

CREATE FUNCTION is_localised_jsonb(data JSONB)
RETURNS BOOLEAN
LANGUAGE SQL
IMMUTABLE
AS $$
    SELECT
        data IS NOT NULL
        AND jsonb_typeof(data) = 'object'
        AND data ? 'en'
        AND data ? 'vi';
$$;

CREATE TABLE products (
    product_id VARCHAR(100) PRIMARY KEY,
    product_type product_type NOT NULL,
    product_name JSONB NOT NULL,
    short_description JSONB NOT NULL,
    short_advantage JSONB NOT NULL,
    description JSONB NOT NULL,
    guide JSONB NOT NULL,
    image_url TEXT,
    slug VARCHAR(255) NOT NULL UNIQUE,
    multiple_variant BOOLEAN NOT NULL DEFAULT FALSE,
    selection_name JSONB,
    CONSTRAINT chk_products_product_name
        CHECK (is_localised_jsonb(product_name)),
    CONSTRAINT chk_products_short_description
        CHECK (is_localised_jsonb(short_description)),
    CONSTRAINT chk_products_short_advantage
        CHECK (is_localised_jsonb(short_advantage)),
    CONSTRAINT chk_products_description
        CHECK (is_localised_jsonb(description)),
    CONSTRAINT chk_products_guide
        CHECK (is_localised_jsonb(guide)),
    CONSTRAINT chk_product_selection_name
        CHECK (
            (multiple_variant = TRUE AND is_localised_jsonb(selection_name))
            OR
            (multiple_variant = FALSE AND selection_name IS NULL)
        )
);

CREATE TABLE product_models (
    model_id VARCHAR(100) PRIMARY KEY,
    product_id VARCHAR(100) NOT NULL,
    product_name JSONB NOT NULL,
    variant JSONB NOT NULL,
    CONSTRAINT fk_product_models_product
        FOREIGN KEY (product_id)
        REFERENCES products (product_id)
        ON DELETE CASCADE,
    CONSTRAINT chk_product_models_product_name
        CHECK (is_localised_jsonb(product_name)),
    CONSTRAINT chk_product_models_variant
        CHECK (is_localised_jsonb(variant))
);

CREATE INDEX idx_products_product_type
    ON products (product_type);

CREATE INDEX idx_product_models_product_id
    ON product_models (product_id);

CREATE TABLE projects (
    project_id VARCHAR(100) PRIMARY KEY,
    name JSONB NOT NULL,
    location JSONB NOT NULL,
    contractor JSONB NOT NULL,
    products JSONB NOT NULL,
    image_url TEXT
);

INSERT INTO projects (project_id, name, location, contractor, products)
VALUES
    (
        'giga',
        '{"en":"Gigamall Shopping Center","vi":"Trung tâm thương mại Gigamall"}',
        '{"en":"Thu Duc, Ho Chi Minh City","vi":"Thủ Đức – TP.HCM"}',
        '{"en":"Thuan Viet","vi":"Thuận Việt"}',
        '{"en":"Concrete spacers","vi":"Viên kê bê tông"}'
    ),
    (
        'lixil',
        '{"en":"Lixil Factory","vi":"Nhà máy Lixil"}',
        '{"en":"Dong Nai, Ho Chi Minh City","vi":"Đồng Nai – TP.HCM"}',
        '{"en":"Japan","vi":"Nhật Bản"}',
        '{"en":"Concrete spacers, drainage covers","vi":"Viên kê bê tông, nắp đan thoát nước"}'
    ),
    (
        'olympus',
        '{"en":"Olympus Factory","vi":"Nhà máy Olympus"}',
        '{"en":"Dong Nai, Ho Chi Minh City","vi":"Đồng Nai – TP.HCM"}',
        '{"en":"Japan","vi":"Nhật Bản"}',
        '{"en":"Concrete spacers, drainage covers","vi":"Viên kê bê tông, nắp đan thoát nước"}'
    );

CREATE TABLE content_images (
    image_key VARCHAR(100) PRIMARY KEY,
    display_name VARCHAR(255) NOT NULL,
    image_url TEXT
);

INSERT INTO content_images (image_key, display_name)
VALUES
    ('brand-logo', 'Website logo'),
    ('home-hero', 'Homepage hero'),
    ('home-story', 'Homepage company image'),
    ('about-hero', 'About page hero'),
    ('products-hero', 'Products page hero'),
    ('projects-hero', 'Projects page hero'),
    ('contact-hero', 'Contact page hero'),
    ('category-spacer', 'Spacer category image'),
    ('category-panel', 'Panel category image'),
    ('category-furniture', 'Furniture category image'),
    ('category-other', 'Other products category image'),
    ('about-company', 'About page company image'),
    ('about-capabilities', 'About page capabilities image'),
    ('category-concrete-material', 'Concrete material category image');
