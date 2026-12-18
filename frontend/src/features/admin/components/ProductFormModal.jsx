import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import CloseIcon from "../../../assets/icons/CloseIcon";
import viCommon from "../../../locales/vi/common.json";
import { categoryKeyToProductType } from "../../products/utils/productCategoryKeys";

import {
  createProduct,
  updateProduct,
  uploadProductImage,
} from "../services/adminService";

const EMPTY_PRODUCT = {
  productId: "",
  slug: "",
  productType: "SPACER",
  productName: { en: "", vi: "" },
  shortDescription: { en: "", vi: "" },
  shortAdvantage: { en: "", vi: "" },
  description: { en: "", vi: "" },
  guide: { en: "", vi: "" },
  imageUrl: null,
  multipleVariant: false,
  selectionName: { en: "", vi: "" },
  models: [],
};

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PRODUCT_TYPE_OPTIONS = Object.entries(viCommon.categories)
  .filter(([categoryKey]) => categoryKey !== "other")
  .map(
  ([categoryKey, label]) => ({
    value: categoryKeyToProductType(categoryKey),
    label,
  }),
);
const VALID_PRODUCT_TYPES = new Set([
  ...PRODUCT_TYPE_OPTIONS.map(({ value }) => value),
  "OTHER", // Keep existing products with the legacy type editable.
]);
const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-600";
const LOCALIZED_TEXT_FIELDS = [
  ["productName", "Tên sản phẩm"],
  ["shortDescription", "Mô tả ngắn"],
  ["shortAdvantage", "Ưu điểm"],
  ["description", "Mô tả"],
  ["guide", "Hướng dẫn sử dụng"],
];

function toEditableAdvantage(value) {
  if (Array.isArray(value)) return value.join("\n");
  if (typeof value === "string") return value;
  return value == null ? "" : JSON.stringify(value);
}

function localizedValues(value, fieldName) {
  if (value == null) return { en: "", vi: "" };
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${fieldName} phải là đối tượng có giá trị en và vi.`);
  }
  return { en: value.en ?? "", vi: value.vi ?? "" };
}

function localizedTextValues(value, fieldName) {
  const values = localizedValues(value, fieldName);
  for (const locale of ["en", "vi"]) {
    if (values[locale] != null && typeof values[locale] !== "string") {
      throw new Error(`${fieldName}.${locale} phải là chuỗi.`);
    }
  }
  return { en: values.en ?? "", vi: values.vi ?? "" };
}

function formatVariantValue(value) {
  return typeof value === "string"
    ? value
    : (JSON.stringify(value, null, 2) ?? "");
}

function getVariantEntries(value) {
  let parsedValue = value;
  if (typeof value === "string") {
    try {
      parsedValue = JSON.parse(value);
    } catch {
      return value.trim() ? [["Chi tiết", value]] : [];
    }
  }

  if (Array.isArray(parsedValue)) {
    return parsedValue.map((entry, index) =>
      entry && typeof entry === "object" && !Array.isArray(entry)
        ? [
            String(entry.name ?? entry.key ?? `Thông số ${index + 1}`),
            entry.value ?? "",
          ]
        : [`Thông số ${index + 1}`, formatVariantValue(entry)],
    );
  }
  if (parsedValue && typeof parsedValue === "object") {
    return Object.entries(parsedValue);
  }
  if (parsedValue == null || parsedValue === "") return [];
  return [["Chi tiết", formatVariantValue(parsedValue)]];
}

function slugifyIdentifier(value) {
  return (
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\u0111/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

function uniqueGeneratedValue(base, existingValues, maxLength) {
  const existing = new Set(
    existingValues.map((value) => String(value).toLowerCase()),
  );
  let suffixNumber = 1;
  let candidate = base.slice(0, maxLength);

  while (existing.has(candidate.toLowerCase())) {
    suffixNumber += 1;
    const suffix = `-${suffixNumber}`;
    candidate = `${base.slice(0, maxLength - suffix.length).replace(/[-_]+$/g, "")}${suffix}`;
  }

  return candidate;
}

function hasVariantDetails(value) {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return false;
    if (text.startsWith("{") || text.startsWith("[")) {
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object")
          return hasVariantDetails(parsed);
      } catch {
        return false;
      }
    }
    return true;
  }
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) {
    return value.some((item) =>
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      Object.prototype.hasOwnProperty.call(item, "name") &&
      Object.prototype.hasOwnProperty.call(item, "value")
        ? String(item.name ?? "").trim() && hasVariantDetails(item.value)
        : hasVariantDetails(item),
    );
  }
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, item]) => key.trim() && hasVariantDetails(item),
    );
  }
  return false;
}

function normalizeProductForm(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Dữ liệu sản phẩm phải là một đối tượng JSON.");
  }
  if (value.models != null && !Array.isArray(value.models)) {
    throw new Error("Danh sách biến thể phải là một mảng.");
  }
  if (value.productType != null && typeof value.productType !== "string") {
    throw new Error("Loại sản phẩm phải là chuỗi.");
  }
  if (value.imageUrl != null && typeof value.imageUrl !== "string") {
    throw new Error("Đường dẫn hình ảnh phải là chuỗi hoặc null.");
  }
  if (
    value.multipleVariant != null &&
    typeof value.multipleVariant !== "boolean"
  ) {
    throw new Error("multipleVariant phải là true hoặc false.");
  }

  const advantage = localizedValues(value.shortAdvantage, "shortAdvantage");
  return {
    ...EMPTY_PRODUCT,
    ...value,
    productId: String(value.productId ?? ""),
    slug: String(value.slug ?? ""),
    productType: String(value.productType ?? "OTHER").toUpperCase(),
    productName: localizedTextValues(value.productName, "productName"),
    shortDescription: localizedTextValues(
      value.shortDescription,
      "shortDescription",
    ),
    shortAdvantage: {
      en: toEditableAdvantage(advantage.en),
      vi: toEditableAdvantage(advantage.vi),
    },
    description: localizedTextValues(value.description, "description"),
    guide: localizedTextValues(value.guide, "guide"),
    imageUrl: value.imageUrl ?? null,
    multipleVariant: Boolean(value.multipleVariant),
    selectionName: localizedTextValues(value.selectionName, "selectionName"),
    models: (value.models ?? []).map((model, index) => {
      if (!model || typeof model !== "object" || Array.isArray(model)) {
        throw new Error(`Biến thể ${index + 1} phải là một đối tượng.`);
      }
      return {
        ...model,
        modelId: String(model.modelId ?? ""),
        productName: localizedTextValues(
          model.productName,
          `model ${index + 1} productName`,
        ),
        variant: Object.fromEntries(
          Object.entries(
            localizedValues(model.variant, `model ${index + 1} variant`),
          ).map(([locale, value]) => [
            locale,
            getVariantEntries(value).map(([name, specificationValue]) => ({
              name,
              value: specificationValue,
            })),
          ]),
        ),
      };
    }),
  };
}

function toProductPayload(form) {
  const advantages = (value) =>
    value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

  return {
    ...form,
    shortAdvantage: {
      en: advantages(form.shortAdvantage.en),
      vi: advantages(form.shortAdvantage.vi),
    },
    imageUrl: form.imageUrl || null,
    selectionName: form.multipleVariant ? form.selectionName : null,
    models: form.multipleVariant
      ? form.models.map((model) => ({
          ...model,
          modelId: String(model.modelId ?? "").trim(),
        }))
      : [],
  };
}

function validateProduct(form, products, currentProduct, savedSlug) {
  const errors = {};
  const productId = String(form.productId ?? "").trim();
  const slug = String(form.slug ?? "").trim();
  const currentSlug = currentProduct?.slug ?? savedSlug;
  const storedProduct = products.find(
    (product) => product.slug === currentSlug,
  );
  const originalProductId =
    currentProduct?.productId ?? storedProduct?.productId;
  const otherProducts = products.filter(
    (product) => product.slug !== currentSlug,
  );

  if (!VALID_PRODUCT_TYPES.has(form.productType)) {
    errors.productType = "Vui lòng chọn loại sản phẩm hợp lệ.";
  }

  if (!productId) {
    errors.productId = "Vui lòng nhập mã sản phẩm.";
  } else if (productId.length > 100) {
    errors.productId = "Mã sản phẩm không được vượt quá 100 ký tự.";
  } else if (originalProductId && productId !== originalProductId) {
    errors.productId = "Không thể thay đổi mã sản phẩm.";
  } else if (otherProducts.some((product) => product.productId === productId)) {
    errors.productId = "Mã sản phẩm này đã tồn tại.";
  }

  if (!slug) {
    errors.slug = "Vui lòng nhập đường dẫn sản phẩm.";
  } else if (slug.length > 255) {
    errors.slug = "Đường dẫn không được vượt quá 255 ký tự.";
  } else if (otherProducts.some((product) => product.slug === slug)) {
    errors.slug = "Đường dẫn này đã tồn tại.";
  }

  for (const [field, label] of LOCALIZED_TEXT_FIELDS) {
    for (const locale of ["en", "vi"]) {
      if (!String(form[field]?.[locale] ?? "").trim()) {
        errors[`${field}.${locale}`] =
          `Vui lòng nhập ${label} bằng tiếng ${locale === "en" ? "Anh" : "Việt"}.`;
      }
    }
  }

  if (form.multipleVariant) {
    for (const locale of ["en", "vi"]) {
      if (!String(form.selectionName?.[locale] ?? "").trim()) {
        errors[`selectionName.${locale}`] =
          `Vui lòng nhập tên bộ chọn biến thể bằng tiếng ${locale === "en" ? "Anh" : "Việt"}.`;
      }
    }
    if (form.models.length === 0) {
      errors.models = "Vui lòng thêm ít nhất một biến thể.";
    }

    const modelIds = new Set();
    const existingModelIds = new Set(
      otherProducts.flatMap((product) =>
        (product.models ?? []).map((model) => model.modelId),
      ),
    );
    form.models.forEach((model, index) => {
      const modelId = String(model.modelId ?? "").trim();
      if (!modelId) {
        errors[`models.${index}.modelId`] = "Vui lòng nhập mã biến thể.";
      } else if (modelId.length > 100) {
        errors[`models.${index}.modelId`] =
          "Mã biến thể không được vượt quá 100 ký tự.";
      } else if (modelIds.has(modelId) || existingModelIds.has(modelId)) {
        errors[`models.${index}.modelId`] = "Mã biến thể này đã tồn tại.";
      }
      modelIds.add(modelId);

      for (const field of ["productName", "variant"]) {
        for (const locale of ["en", "vi"]) {
          const fieldValue = model[field]?.[locale];
          const hasValue =
            field === "variant"
              ? hasVariantDetails(fieldValue)
              : Boolean(String(fieldValue ?? "").trim());
          if (!hasValue) {
            errors[`models.${index}.${field}.${locale}`] =
              `Vui lòng nhập ${field === "productName" ? "tên biến thể" : "thông số biến thể"} bằng tiếng ${locale === "en" ? "Anh" : "Việt"}.`;
          }
        }
      }
    });
  }

  if (String(form.imageUrl ?? "").length > 255) {
    errors.imageUrl = "Đường dẫn hình ảnh không được vượt quá 255 ký tự.";
  }

  return errors;
}

function LocalizedField({
  name,
  label,
  values,
  onChange,
  errors,
  multiline = false,
}) {
  const Field = multiline ? "textarea" : "input";

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {["en", "vi"].map((locale) => {
          const error = errors[`${name}.${locale}`];
          const id = `${name}-${locale}`;
          return (
            <label
              key={locale}
              className="block text-xs font-medium text-concrete"
              htmlFor={id}
            >
              {locale === "en" ? "Tiếng Anh" : "Tiếng Việt"}
              <Field
                id={id}
                type={multiline ? undefined : "text"}
                rows={multiline ? 3 : undefined}
                value={values?.[locale] ?? ""}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => onChange(locale, event.target.value)}
                className={`${FIELD_CLASS} ${error ? "border-red-500" : ""}`}
              />
              {error && (
                <span
                  id={`${id}-error`}
                  className="mt-1 block text-xs text-red-700"
                >
                  {error}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function LocalizedVariantField({ name, values, onChange, errors }) {
  function updateEntries(locale, entries) {
    onChange(
      locale,
      entries.map(([name, value]) => ({ name, value })),
    );
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">Thông số biến thể</legend>
      <p className="text-xs text-concrete">
        Nhập từng thông số và giá trị tương ứng bằng cả hai ngôn ngữ. Ví dụ: Quy
        cách đóng gói → 600 cái/túi.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {["en", "vi"].map((locale) => {
          const error = errors[`${name}.${locale}`];
          const entries = getVariantEntries(values?.[locale] ?? "");
          return (
            <div
              key={locale}
              className="space-y-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              <h4 className="text-xs font-semibold text-concrete">
                {locale === "en" ? "Tiếng Anh" : "Tiếng Việt"}
              </h4>
              {entries.map(([label, value], index) => (
                <div
                  key={`${locale}-${index}`}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2"
                >
                  <label
                    className="block text-xs font-medium text-concrete"
                    htmlFor={`${name}-${locale}-${index}-label`}
                  >
                    Tên thông số
                    <input
                      id={`${name}-${locale}-${index}-label`}
                      value={label}
                      onChange={(event) => {
                        const nextEntries = [...entries];
                        nextEntries[index] = [event.target.value, value];
                        updateEntries(locale, nextEntries);
                      }}
                      placeholder="Ví dụ: Quy cách đóng gói"
                      className={FIELD_CLASS}
                    />
                  </label>
                  <label
                    className="block text-xs font-medium text-concrete"
                    htmlFor={`${name}-${locale}-${index}-value`}
                  >
                    Giá trị
                    <input
                      id={`${name}-${locale}-${index}-value`}
                      value={formatVariantValue(value)}
                      aria-invalid={Boolean(error)}
                      aria-describedby={
                        error ? `${name}-${locale}-error` : undefined
                      }
                      onChange={(event) => {
                        const nextEntries = [...entries];
                        nextEntries[index] = [label, event.target.value];
                        updateEntries(locale, nextEntries);
                      }}
                      placeholder="Ví dụ: 600 cái/túi"
                      className={`${FIELD_CLASS} ${error ? "border-red-500" : ""}`}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Xóa ${label || "thông số"}`}
                    onClick={() =>
                      updateEntries(
                        locale,
                        entries.filter((_, entryIndex) => entryIndex !== index),
                      )
                    }
                    className="mb-1 rounded-md px-2 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    Xóa
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => updateEntries(locale, [...entries, ["", ""]])}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50"
              >
                Thêm thông số
              </button>
              {error && (
                <p
                  id={`${name}-${locale}-error`}
                  role="alert"
                  className="text-xs text-red-700"
                >
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

function ProductFormModal({
  product,
  products,
  onClose,
  onSaved,
  onProductsChanged,
}) {
  const [form, setForm] = useState(() =>
    normalizeProductForm(product ?? EMPTY_PRODUCT),
  );
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(
      toProductPayload(normalizeProductForm(product ?? EMPTY_PRODUCT)),
      null,
      2,
    ),
  );
  const [jsonError, setJsonError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(product?.imageUrl ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [savedSlug, setSavedSlug] = useState(product?.slug ?? null);
  const [autoProductId, setAutoProductId] = useState(() => !product);
  const [autoSlug, setAutoSlug] = useState(() => !product);
  const [autoModelIds, setAutoModelIds] = useState(() => new Set());
  const isEditing = Boolean(product || savedSlug);
  const formRef = useRef(null);
  const jsonEditorRef = useRef(null);

  const moveToIssue = useCallback((target) => {
    if (!target) return;
    const disclosure = target.closest("details");
    if (disclosure) disclosure.open = true;

    const formElement = formRef.current;
    if (formElement?.contains(target)) {
      const formBounds = formElement.getBoundingClientRect();
      const targetBounds = target.getBoundingClientRect();
      formElement.scrollTo({
        top: formElement.scrollTop + targetBounds.top - formBounds.top - 96,
        behavior: "smooth",
      });
    } else {
      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
    }

    target.focus?.({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!imagePreview.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useLayoutEffect(() => {
    const target = jsonError
      ? jsonEditorRef.current
      : formRef.current?.querySelector('[aria-invalid="true"]:not(:disabled)');

    moveToIssue(target);
  }, [fieldErrors, jsonError, moveToIssue]);

  function replaceForm(nextForm) {
    setForm(nextForm);
    setJsonText(JSON.stringify(toProductPayload(nextForm), null, 2));
    setJsonError("");
    setFieldErrors({});
    setError("");
  }

  function updateField(field, value) {
    const nextForm = { ...form, [field]: value };
    if (field === "productId") setAutoProductId(false);
    if (field === "slug") setAutoSlug(false);
    if (field === "productId") replaceForm(refreshAutoModelIds(nextForm));
    else replaceForm(nextForm);
    if (field === "imageUrl" && !imageFile) setImagePreview(value || "");
  }

  function generatedProductValues(sourceForm) {
    const name = sourceForm.productName.en || sourceForm.productName.vi;
    if (!String(name ?? "").trim()) return { productId: "", slug: "" };

    const baseSlug = slugifyIdentifier(name);
    const currentSlug = product?.slug ?? savedSlug;
    const otherProducts = products.filter((item) => item.slug !== currentSlug);
    return {
      productId: uniqueGeneratedValue(
        `PROD_${baseSlug.replace(/-/g, "_").toUpperCase()}`,
        otherProducts.map((item) => item.productId),
        100,
      ),
      slug: uniqueGeneratedValue(
        baseSlug,
        otherProducts.map((item) => item.slug),
        255,
      ),
    };
  }

  function syncProductId() {
    setAutoProductId(true);
    const { productId } = generatedProductValues(form);
    replaceForm(refreshAutoModelIds({ ...form, productId }));
  }

  function syncProductSlug() {
    setAutoSlug(true);
    const { slug } = generatedProductValues(form);
    replaceForm({ ...form, slug });
  }

  function syncModelId(index) {
    const nextForm = {
      ...form,
      models: form.models.map((model, modelIndex) =>
        modelIndex === index ? { ...model, modelId: "" } : model,
      ),
    };
    setAutoModelIds((autoIds) => {
      const nextAutoIds = new Set(autoIds);
      nextAutoIds.delete(form.models[index].modelId);
      return nextAutoIds;
    });
    replaceForm(refreshAutoModelIds(nextForm));
  }

  function refreshAutoModelIds(sourceForm) {
    const previousAutoIds = autoModelIds;
    const refreshedAutoIds = new Set();
    const generatedIds = [];
    const currentSlug = product?.slug ?? savedSlug;
    const externalModelIds = products
      .filter((item) => item.slug !== currentSlug)
      .flatMap((item) =>
        (item.models ?? []).map((itemModel) => itemModel.modelId),
      );
    const models = sourceForm.models.map((model, index) => {
      const wasAutoGenerated = previousAutoIds.has(model.modelId);
      if (model.modelId && !wasAutoGenerated) return model;

      const variantName = model.productName.en || model.productName.vi;
      if (!String(variantName ?? "").trim()) return { ...model, modelId: "" };

      const productName =
        sourceForm.productName.en || sourceForm.productName.vi;
      const parentId = slugifyIdentifier(sourceForm.productId || productName);
      const baseId = `model-${parentId}-${slugifyIdentifier(variantName)}`;
      const preservedModelIds = sourceForm.models
        .filter((_, modelIndex) => modelIndex !== index)
        .map((otherModel) => otherModel.modelId)
        .filter((modelId) => modelId && !previousAutoIds.has(modelId));
      const modelId = uniqueGeneratedValue(
        baseId,
        [...externalModelIds, ...preservedModelIds, ...generatedIds],
        100,
      );
      generatedIds.push(modelId);
      refreshedAutoIds.add(modelId);
      return { ...model, modelId };
    });

    setAutoModelIds(refreshedAutoIds);
    return { ...sourceForm, models };
  }

  function refreshAutoProductIdentifiers(sourceForm) {
    if (isEditing && !autoSlug) return sourceForm;

    const generated = generatedProductValues(sourceForm);
    return {
      ...sourceForm,
      productId:
        !isEditing && autoProductId
          ? generated.productId
          : sourceForm.productId,
      slug: autoSlug ? generated.slug : sourceForm.slug,
    };
  }

  function updateProductName(nextForm) {
    const withIdentifiers = refreshAutoProductIdentifiers(nextForm);
    replaceForm(refreshAutoModelIds(withIdentifiers));
  }

  function updateLocalizedField(field, locale, value) {
    const nextForm = {
      ...form,
      [field]: { ...form[field], [locale]: value },
    };
    if (field === "productName") updateProductName(nextForm);
    else replaceForm(nextForm);
  }

  function updateModelField(index, field, locale, value) {
    const nextForm = {
      ...form,
      models: form.models.map((model, modelIndex) =>
        modelIndex === index
          ? { ...model, [field]: { ...model[field], [locale]: value } }
          : model,
      ),
    };
    replaceForm(
      field === "productName" ? refreshAutoModelIds(nextForm) : nextForm,
    );
  }

  function updateModelId(index, value) {
    const currentModelId = form.models[index].modelId;
    setAutoModelIds((autoIds) => {
      const nextAutoIds = new Set(autoIds);
      if (nextAutoIds.has(currentModelId)) {
        nextAutoIds.delete(currentModelId);
        if (value.trim()) nextAutoIds.add(value);
      }
      return nextAutoIds;
    });
    replaceForm({
      ...form,
      models: form.models.map((model, modelIndex) =>
        modelIndex === index ? { ...model, modelId: value } : model,
      ),
    });
  }

  function updateModelVariant(index, locale, value) {
    replaceForm({
      ...form,
      models: form.models.map((model, modelIndex) =>
        modelIndex === index
          ? { ...model, variant: { ...model.variant, [locale]: value } }
          : model,
      ),
    });
  }

  function handleJsonChange(event) {
    const text = event.target.value;
    setJsonText(text);
    setFieldErrors({});
    setAutoProductId(false);
    setAutoSlug(false);
    setAutoModelIds(new Set());
    try {
      const nextForm = normalizeProductForm(JSON.parse(text));
      setForm(nextForm);
      if (!imageFile) setImagePreview(nextForm.imageUrl || "");
      setJsonError("");
      setError("");
    } catch (jsonParseError) {
      setJsonError(
        jsonParseError instanceof SyntaxError
          ? "Vui lòng nhập JSON hợp lệ."
          : jsonParseError.message,
      );
    }
  }

  function handleJsonBlur() {
    if (jsonError) return;
    setJsonText(JSON.stringify(toProductPayload(form), null, 2));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] ?? null;
    setError("");
    if (file && !IMAGE_TYPES.has(file.type)) {
      setError("Vui lòng chọn ảnh JPEG, PNG hoặc WebP.");
      event.target.value = "";
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError("Dung lượng ảnh không được vượt quá 10 MB.");
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : form.imageUrl || "");
  }

  function applyRequestError(requestError) {
    const message = requestError.message;
    const errors = {};
    if (/product id already exists/i.test(message)) {
      errors.productId = "Mã sản phẩm này đã tồn tại.";
    } else if (/productid cannot be changed/i.test(message)) {
      errors.productId = "Không thể thay đổi mã sản phẩm.";
    } else if (/product slug already exists/i.test(message)) {
      errors.slug = "Đường dẫn này đã tồn tại.";
    } else if (/invalid product type/i.test(message)) {
      errors.productType = "Vui lòng chọn loại sản phẩm hợp lệ.";
    }
    setFieldErrors(errors);
    setError(
      Object.values(errors)[0] ?? "Không thể lưu sản phẩm. Vui lòng thử lại.",
    );
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    if (jsonError) {
      setError("Vui lòng sửa lỗi JSON trước khi lưu.");
      return;
    }

    const validationErrors = validateProduct(
      form,
      products,
      product,
      savedSlug,
    );
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("Vui lòng sửa các trường được đánh dấu.");
      return;
    }
    if (imageFile && !/^[A-Za-z0-9_-]{1,100}$/.test(form.productId.trim())) {
      setFieldErrors({
        productId: "Mã sản phẩm dùng để đặt tên ảnh chỉ được chứa chữ cái, chữ số, dấu gạch dưới và gạch nối.",
      });
      setError("Vui lòng sửa mã sản phẩm trước khi tải ảnh lên.");
      return;
    }

    const payload = toProductPayload({
      ...form,
      productId: form.productId.trim(),
      slug: form.slug.trim(),
    });
    const previousSlug = product?.slug ?? savedSlug;
    const wasEditing = Boolean(previousSlug);
    const uploadingImage = Boolean(imageFile);
    let uploadedImageUrl = "";

    setIsSaving(true);
    setSaveStatus("Đang lưu sản phẩm...");
    try {
      if (previousSlug) {
        await updateProduct(previousSlug, payload);
      } else {
        await createProduct(payload);
        setSavedSlug(payload.slug);
      }

      if (imageFile) {
        setSaveStatus("Đang tải hình ảnh lên...");
        try {
          const savedProduct = await uploadProductImage(
            payload.slug,
            imageFile,
          );
          if (!savedProduct?.imageUrl) {
            throw new Error(
              "Tải ảnh hoàn tất nhưng không nhận được đường dẫn hình ảnh.",
            );
          }
          uploadedImageUrl = savedProduct.imageUrl;
          const updatedForm = { ...form, imageUrl: savedProduct.imageUrl };
          setForm(updatedForm);
          setJsonText(JSON.stringify(toProductPayload(updatedForm), null, 2));
          setImageFile(null);
          setImagePreview(savedProduct.imageUrl);
        } catch {
          await onProductsChanged();
          setError(
            "Đã lưu sản phẩm nhưng tải ảnh lên thất bại. Vui lòng kiểm tra kết nối và thử lại.",
          );
          setSavedSlug(payload.slug);
          return;
        }
      }

      const message = wasEditing ? "Đã cập nhật sản phẩm." : "Đã tạo sản phẩm.";
      const imageMessage = uploadingImage
        ? ` Đã tải hình ảnh lên: ${uploadedImageUrl}`
        : form.imageUrl
          ? " Đã lưu đường dẫn hình ảnh; không tải tệp lên."
          : "";
      await onSaved(`${message}${imageMessage}`);
    } catch (requestError) {
      applyRequestError(requestError);
    } finally {
      setIsSaving(false);
      setSaveStatus("");
    }
  }

  const productIdDisabled = Boolean(product || savedSlug);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-dark/60 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
        className="mx-auto my-2 flex max-h-[calc(100vh-1rem)] max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:my-0 sm:max-h-[calc(100vh-3rem)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4">
          <div>
            <h2 id="product-form-title" className="text-xl font-bold">
              {isEditing ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm"}
            </h2>
            <p className="mt-1 text-sm text-concrete">
              Nhập thông tin sản phẩm vào biểu mẫu. Chỉnh sửa JSON là tùy chọn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Đóng biểu mẫu sản phẩm"
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            <CloseIcon className="mr-2 inline-block h-4 w-4 align-middle" />
            Đóng
          </button>
        </header>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
          <form
            ref={formRef}
            noValidate
            onSubmit={handleSave}
            className="min-h-0 space-y-5 overflow-y-auto p-5"
          >
            {error && (
              <div
                role="alert"
                className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() =>
                    moveToIssue(
                      jsonError
                        ? jsonEditorRef.current
                        : formRef.current?.querySelector(
                            '[aria-invalid="true"]:not(:disabled)',
                          ),
                    )
                  }
                  className="shrink-0 font-semibold underline underline-offset-2"
                >
                  Đến trường bị lỗi
                </button>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="block text-sm font-semibold">
                <label htmlFor="product-id">Mã sản phẩm</label>
                <input
                  id="product-id"
                  required
                  disabled={productIdDisabled}
                  maxLength={100}
                  value={form.productId}
                  aria-invalid={Boolean(fieldErrors.productId)}
                  aria-describedby={
                    fieldErrors.productId ? "product-id-error" : undefined
                  }
                  onChange={(event) =>
                    updateField("productId", event.target.value)
                  }
                  className={`${FIELD_CLASS} disabled:bg-gray-100 ${fieldErrors.productId ? "border-red-500" : ""}`}
                />
                {!productIdDisabled && (
                  <>
                    <button
                      type="button"
                      disabled={
                        !(form.productName.en || form.productName.vi).trim()
                      }
                      onClick={syncProductId}
                      className="mt-2 text-xs font-semibold text-brand-700 hover:underline disabled:text-gray-400"
                    >
                      Đồng bộ mã theo tên
                    </button>
                  </>
                )}
                {fieldErrors.productId && (
                  <span
                    id="product-id-error"
                    className="mt-1 block text-xs text-red-700"
                  >
                    {fieldErrors.productId}
                  </span>
                )}
              </div>
              <div className="block text-sm font-semibold">
                <label htmlFor="product-slug">Đường dẫn sản phẩm</label>
                <input
                  id="product-slug"
                  required
                  maxLength={255}
                  value={form.slug}
                  aria-invalid={Boolean(fieldErrors.slug)}
                  aria-describedby={
                    fieldErrors.slug ? "product-slug-error" : undefined
                  }
                  onChange={(event) => updateField("slug", event.target.value)}
                  className={`${FIELD_CLASS} ${fieldErrors.slug ? "border-red-500" : ""}`}
                />
                <button
                  type="button"
                  disabled={
                    !(form.productName.en || form.productName.vi).trim()
                  }
                  onClick={syncProductSlug}
                  className="mt-2 text-xs font-semibold text-brand-700 hover:underline disabled:text-gray-400"
                >
                  Đồng bộ đường dẫn theo tên
                </button>
                {fieldErrors.slug && (
                  <span
                    id="product-slug-error"
                    className="mt-1 block text-xs text-red-700"
                  >
                    {fieldErrors.slug}
                  </span>
                )}
              </div>
              <label
                className="block text-sm font-semibold sm:col-span-2"
                htmlFor="product-type"
              >
                Loại sản phẩm
                <select
                  id="product-type"
                  value={form.productType}
                  onChange={(event) => updateField("productType", event.target.value)}
                  aria-invalid={Boolean(fieldErrors.productType)}
                  className={`${FIELD_CLASS} ${fieldErrors.productType ? "border-red-500" : ""}`}
                >
                  {!PRODUCT_TYPE_OPTIONS.some(({ value }) => value === form.productType) && (
                    <option value={form.productType} disabled>
                      Danh mục cũ (sản phẩm hiện có)
                    </option>
                  )}
                  {PRODUCT_TYPE_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                {fieldErrors.productType && (
                  <span className="mt-1 block text-xs text-red-700">
                    {fieldErrors.productType}
                  </span>
                )}
              </label>
            </div>

            {LOCALIZED_TEXT_FIELDS.map(([field, label]) => (
              <LocalizedField
                key={field}
                name={field}
                label={
                  field === "shortAdvantage"
                    ? `${label} (mỗi dòng một ý)`
                    : label
                }
                values={form[field]}
                errors={fieldErrors}
                multiline={field !== "productName"}
                onChange={(locale, value) =>
                  updateLocalizedField(field, locale, value)
                }
              />
            ))}

            <div className="space-y-3">
              <label
                className="block text-sm font-semibold"
                htmlFor="product-image-url"
              >
                Đường dẫn hình ảnh (không bắt buộc)
                <input
                  id="product-image-url"
                  type="text"
                  inputMode="url"
                  spellCheck="false"
                  value={form.imageUrl ?? ""}
                  maxLength={255}
                  aria-invalid={Boolean(fieldErrors.imageUrl)}
                  onChange={(event) =>
                    updateField("imageUrl", event.target.value || null)
                  }
                  className={`${FIELD_CLASS} ${fieldErrors.imageUrl ? "border-red-500" : ""}`}
                  placeholder="https://example.com/product.jpg"
                />
                {fieldErrors.imageUrl && (
                  <span className="mt-1 block text-xs text-red-700">
                    {fieldErrors.imageUrl}
                  </span>
                )}
              </label>
              <label
                className="block text-sm font-semibold"
                htmlFor="product-image-file"
              >
                Hoặc tải ảnh lên
                <input
                  id="product-image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="mt-2 block w-full text-sm text-concrete file:mr-4 file:rounded-md file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                />
                <span className="mt-1 block text-xs font-normal text-concrete">
                  Chọn tệp để tải lên. Hỗ trợ JPEG, PNG hoặc WebP; dung lượng
                  tối đa 10 MB.
                </span>
              </label>
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Xem trước hình ảnh sản phẩm"
                  className="h-40 w-full rounded-lg border border-gray-200 object-contain"
                />
              )}
            </div>

            <div className="space-y-4 rounded-lg border border-gray-200 p-4">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.multipleVariant}
                  onChange={(event) =>
                    updateField("multipleVariant", event.target.checked)
                  }
                  className="h-4 w-4 accent-brand-600"
                />
                Sản phẩm có biến thể
              </label>

              {form.multipleVariant && (
                <>
                  <LocalizedField
                    name="selectionName"
                    label="Tên bộ chọn biến thể"
                    values={form.selectionName}
                    errors={fieldErrors}
                    onChange={(locale, value) =>
                      updateLocalizedField("selectionName", locale, value)
                    }
                  />
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">Các biến thể</h3>
                      <button
                        type="button"
                        onClick={() =>
                          updateField("models", [
                            ...form.models,
                            {
                              modelId: "",
                              productName: { en: "", vi: "" },
                              variant: { en: "", vi: "" },
                            },
                          ])
                        }
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:bg-gray-50"
                      >
                        Thêm biến thể
                      </button>
                    </div>
                    {fieldErrors.models && (
                      <p role="alert" className="text-sm text-red-700">
                        {fieldErrors.models}
                      </p>
                    )}
                    {form.models.map((model, index) => (
                      <fieldset
                        key={index}
                        className="space-y-3 rounded-lg bg-gray-50 p-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <legend className="text-sm font-semibold">
                            Biến thể {index + 1}
                          </legend>
                          <button
                            type="button"
                            onClick={() => {
                              setAutoModelIds((autoIds) => {
                                const nextAutoIds = new Set(autoIds);
                                nextAutoIds.delete(model.modelId);
                                return nextAutoIds;
                              });
                              updateField(
                                "models",
                                form.models.filter(
                                  (_, modelIndex) => modelIndex !== index,
                                ),
                              );
                            }}
                            className="text-sm font-semibold text-red-700 hover:underline"
                          >
                            Xóa biến thể
                          </button>
                        </div>
                        <div className="block text-sm font-medium">
                          <label htmlFor={`model-id-${index}`}>
                            Mã biến thể
                          </label>
                          <input
                            id={`model-id-${index}`}
                            required
                            maxLength={100}
                            value={model.modelId}
                            aria-invalid={Boolean(
                              fieldErrors[`models.${index}.modelId`],
                            )}
                            onChange={(event) =>
                              updateModelId(index, event.target.value)
                            }
                            className={`${FIELD_CLASS} ${fieldErrors[`models.${index}.modelId`] ? "border-red-500" : ""}`}
                          />
                          <button
                            type="button"
                            disabled={
                              !(
                                model.productName.en || model.productName.vi
                              ).trim()
                            }
                            onClick={() => syncModelId(index)}
                            className="mt-2 text-xs font-semibold text-brand-700 hover:underline disabled:text-gray-400"
                          >
                            Đồng bộ mã theo tên biến thể
                          </button>
                          {fieldErrors[`models.${index}.modelId`] && (
                            <span className="mt-1 block text-xs text-red-700">
                              {fieldErrors[`models.${index}.modelId`]}
                            </span>
                          )}
                        </div>
                        <LocalizedField
                          name={`models.${index}.productName`}
                          label="Tên biến thể"
                          values={model.productName}
                          errors={fieldErrors}
                          onChange={(locale, value) =>
                            updateModelField(
                              index,
                              "productName",
                              locale,
                              value,
                            )
                          }
                        />
                        <LocalizedVariantField
                          name={`models.${index}.variant`}
                          values={model.variant}
                          errors={fieldErrors}
                          onChange={(locale, value) =>
                            updateModelVariant(index, locale, value)
                          }
                        />
                      </fieldset>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 border-t border-gray-200 pt-4">
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {isSaving
                  ? saveStatus
                  : isEditing
                    ? "Lưu thay đổi"
                    : "Tạo sản phẩm"}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-lg border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
            </div>
          </form>

          <aside className="min-h-[80px] min-w-0 border-t border-gray-200 p-5 lg:border-l lg:border-t-0">
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-dark">
                Nâng cao: JSON sản phẩm (không bắt buộc)
              </summary>
              <p className="mt-2 text-xs text-concrete">
                Chỉnh sửa JSON tại đây; dữ liệu hợp lệ sẽ đồng bộ với biểu mẫu.
              </p>
              {jsonError && (
                <p role="alert" className="mt-2 text-xs text-red-700">
                  {jsonError}
                </p>
              )}
              <textarea
                ref={jsonEditorRef}
                id="product-json"
                value={jsonText}
                onChange={handleJsonChange}
                onBlur={handleJsonBlur}
                disabled={isSaving}
                spellCheck="false"
                aria-invalid={Boolean(jsonError)}
                className={`mt-3 min-h-[300px] w-full resize-y rounded-lg border bg-gray-50 p-4 font-mono text-xs leading-5 outline-none focus:border-brand-600 ${jsonError ? "border-red-500" : "border-gray-300"}`}
              />
            </details>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default ProductFormModal;
