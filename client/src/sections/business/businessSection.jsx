import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import ModuleTwo from "./ModuleTwo.jsx";



// ======================================================
// API CONFIGURATION
// ======================================================

// Your browser screenshot shows backend port 1798.
// VITE_API_URL in .env takes priority.
const API_ROOT = (
  import.meta.env.VITE_API_URL || "http://localhost:1798/api"
).replace(/\/+$/, "");

const API_BASE = /\/business$/i.test(API_ROOT)
  ? API_ROOT
  : `${API_ROOT}/business`;

// ======================================================
// INITIAL DATA
// ======================================================

const EMPTY_BUSINESS = {
  businessName: "",
  category: "",
  description: "",
  contact: {
    phone: "",
    email: "",
    address: "",
    website: "",
  },
  operatingHours: "",
  address: "",
  website: "",
};

const EMPTY_PRODUCT = {
  productName: "",
  category: "",
  description: "",
  price: "",
  stockQuantity: "0",
  isAvailable: true,
  productImage: "",
  sku: "",
};

// ======================================================
// AUTHENTICATION
// ======================================================

function getToken(auth, getAuth) {
  let currentAuth = auth;

  if (!currentAuth && typeof getAuth === "function") {
    try {
      currentAuth = getAuth();
    } catch {
      currentAuth = null;
    }
  }

  if (typeof currentAuth === "string") {
    return currentAuth;
  }

  if (
    currentAuth?.token ||
    currentAuth?.accessToken ||
    currentAuth?.user?.token
  ) {
    return (
      currentAuth.token ||
      currentAuth.accessToken ||
      currentAuth.user.token
    );
  }

  if (typeof window === "undefined") return "";

  const keys = [
    "token",
    "accessToken",
    "jwt",
    "authToken",
  ];

  for (const key of keys) {
    const value = window.localStorage.getItem(key);
    if (value) return value;
  }

  const objectKeys = [
    "auth",
    "user",
    "currentUser",
  ];

  for (const key of objectKeys) {
    try {
      const value = JSON.parse(
        window.localStorage.getItem(key) || "null"
      );

      if (value?.token) return value.token;
      if (value?.accessToken) return value.accessToken;
    } catch {
      // Ignore invalid JSON
    }
  }

  return "";
}

function detectAdmin(auth, getAuth, adminProp) {
  if (adminProp) return true;

  let current = auth;

  if (!current && typeof getAuth === "function") {
    try {
      current = getAuth();
    } catch {
      current = null;
    }
  }

  const role =
    current?.role ||
    current?.user?.role ||
    current?.user?.userRole ||
    "";

  return String(role).toLowerCase() === "admin";
}

// ======================================================
// IMAGE HELPERS
// ======================================================

function readImage(file) {
  if (!file) return Promise.resolve("");

  if (!file.type.startsWith("image/")) {
    return Promise.reject(
      new Error("Please select a valid image.")
    );
  }

  if (file.size > 2 * 1024 * 1024) {
    return Promise.reject(
      new Error("Image must be smaller than 2 MB.")
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(String(reader.result));
    };

    reader.onerror = () => {
      reject(new Error("Could not read image."));
    };

    reader.readAsDataURL(file);
  });
}

function getImageUrl(value) {
  if (!value) return "";

  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value;
  }

  const origin = API_ROOT.replace(/\/api$/i, "");

  return `${origin}/${String(value).replace(/^\/+/, "")}`;
}

// ======================================================
// BACKEND DATA NORMALIZATION
// ======================================================

function normalizeBusiness(b = {}) {
  const contact =
    typeof b.contact === "object" && b.contact !== null
      ? b.contact
      : {};

  return {
    ...b,

    id: b._id || b.id,

    businessName:
      b.businessName || b.name || "Unnamed business",

    category: b.category || "",

    description: b.description || "",

    contact: {
      phone: contact.phone || "",
      email: contact.email || "",
      address: contact.address || "",
      website: contact.website || "",
    },

    operatingHours: b.operatingHours || "",

    address: b.address || contact.address || "",

    website: b.website || contact.website || "",

    logo: b.logo || "",

    status: b.status || "pending",
  };
}

function normalizeProduct(p = {}) {
  const stock = Number(
    p.stockQuantity ?? p.stock ?? 0
  );

  const available =
    Boolean(p.isAvailable ?? p.available) &&
    stock > 0;

  return {
    ...p,

    id: p._id || p.id,

    productName:
      p.productName || p.name || "Unnamed listing",

    category: p.category || "",

    description: p.description || "",

    price: Number(p.price || 0),

    stockQuantity: stock,

    isAvailable: available,

    productImage:
      p.productImage || p.image || "",

    sku: p.sku || "",
  };
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function BusinessSection({
  auth,
  getAuth,
  isAdmin: adminProp = false,
}) {
  // ----------------------------------------------------
  // STATE
  // ----------------------------------------------------

  const [token, setToken] = useState(
    () => getToken(auth, getAuth)
  );

  const [isAdmin, setIsAdmin] = useState(
    () => detectAdmin(auth, getAuth, adminProp)
  );

  const [tab, setTab] = useState("mine");

  const [businesses, setBusinesses] = useState([]);

  const [publicBusinesses, setPublicBusinesses] =
    useState([]);

  const [pendingBusinesses, setPendingBusinesses] =
    useState([]);

  const [selectedBusiness, setSelectedBusiness] =
    useState(null);

  const [products, setProducts] = useState([]);

  const [publicProducts, setPublicProducts] =
    useState([]);

  const [publicSelected, setPublicSelected] =
    useState(null);

  const [businessForm, setBusinessForm] =
    useState(EMPTY_BUSINESS);

  const [productForm, setProductForm] =
    useState(EMPTY_PRODUCT);

  const [businessLogo, setBusinessLogo] =
    useState(null);

  const [productImage, setProductImage] =
    useState(null);

  const [editingBusiness, setEditingBusiness] =
    useState(null);

  const [editingProduct, setEditingProduct] =
    useState(null);

  const [showBusinessForm, setShowBusinessForm] =
    useState(false);

  const [showProductForm, setShowProductForm] =
    useState(false);

  const [search, setSearch] = useState("");

  const [categoryFilter, setCategoryFilter] =
    useState("");

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  // ----------------------------------------------------
  // API HELPER
  // ----------------------------------------------------

  const api = useCallback(
    async (path, options = {}) => {
      const headers = {
        Accept: "application/json",
        ...(options.headers || {}),
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      let body = options.body;

      if (
        body &&
        typeof body !== "string" &&
        !(body instanceof FormData)
      ) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(body);
      }

      const response = await fetch(
        `${API_BASE}${path}`,
        {
          ...options,
          headers,
          body,
          credentials: "include",
        }
      );

      const raw = await response.text();

      let data = {};

      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          throw new Error(
            `Invalid server response (${response.status}).`
          );
        }
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
          `Request failed: ${response.status}`
        );
      }

      return data;
    },
    [token]
  );

  // ----------------------------------------------------
  // LOAD BUSINESS DATA
  // ----------------------------------------------------

  const loadMine = useCallback(async () => {
    const result = await api("/my");

    setBusinesses(
      (result.businesses || []).map(normalizeBusiness)
    );
  }, [api]);

  const loadPublic = useCallback(async () => {
    const params = new URLSearchParams();

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (categoryFilter) {
      params.set("category", categoryFilter);
    }

    const query = params.toString();

    const result = await api(
      `/public${query ? `?${query}` : ""}`
    );

    setPublicBusinesses(
      (result.businesses || []).map(normalizeBusiness)
    );
  }, [api, search, categoryFilter]);

  const loadPending = useCallback(async () => {
    const result = await api("/admin/pending");

    setPendingBusinesses(
      (result.businesses || []).map(normalizeBusiness)
    );
  }, [api]);

  // ----------------------------------------------------
  // REFRESH
  // ----------------------------------------------------

  const refresh = useCallback(async () => {
    if (!token) {
      setError(
        "Login token not found. Please log in again."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadMine(),
        loadPublic(),
        ...(isAdmin ? [loadPending()] : []),
      ]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [
    token,
    isAdmin,
    loadMine,
    loadPublic,
    loadPending,
  ]);

  useEffect(() => {
    setToken(getToken(auth, getAuth));
    setIsAdmin(detectAdmin(auth, getAuth, adminProp));
  }, [auth, getAuth, adminProp]);

  useEffect(() => {
    if (token) refresh();
  }, [token, refresh]);

  // ----------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------

  const stats = useMemo(() => {
    return {
      total: businesses.length,

      approved: businesses.filter(
        (b) => b.status === "approved"
      ).length,

      pending: businesses.filter(
        (b) => b.status === "pending"
      ).length,

      rejected: businesses.filter(
        (b) => b.status === "rejected"
      ).length,

      items: products.length,
    };
  }, [businesses, products]);

  // ====================================================
  // BUSINESS MANAGEMENT
  // ====================================================

  function updateBusinessField(field, value) {
    setBusinessForm((old) => ({
      ...old,
      [field]: value,
    }));
  }

  function updateContactField(field, value) {
    setBusinessForm((old) => ({
      ...old,
      contact: {
        ...old.contact,
        [field]: value,
      },
    }));
  }

  function openNewBusinessForm() {
    setEditingBusiness(null);
    setBusinessForm({
      ...EMPTY_BUSINESS,
      contact: { ...EMPTY_BUSINESS.contact },
    });
    setBusinessLogo(null);
    setShowBusinessForm(true);
    setTab("mine");
  }

  function startEditBusiness(b) {
    setEditingBusiness(b.id);

    setBusinessForm({
      businessName: b.businessName,
      category: b.category,
      description: b.description,

      contact: {
        phone: b.contact.phone,
        email: b.contact.email,
        address: b.contact.address,
        website: b.contact.website,
      },

      operatingHours: b.operatingHours,
      address: b.address,
      website: b.website,
    });

    setBusinessLogo(null);
    setShowBusinessForm(true);
    setTab("mine");
  }

  async function saveBusiness(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        ...businessForm,
      };

      if (businessLogo) {
        payload.logo = await readImage(businessLogo);
      }

      await api(
        editingBusiness
          ? `/${editingBusiness}`
          : "/",
        {
          method: editingBusiness ? "PATCH" : "POST",
          body: payload,
        }
      );

      setShowBusinessForm(false);
      setEditingBusiness(null);
      setBusinessLogo(null);

      setBusinessForm({
        ...EMPTY_BUSINESS,
        contact: { ...EMPTY_BUSINESS.contact },
      });

      await loadMine();

      setNotice(
        editingBusiness
          ? "Business updated and submitted for re-approval."
          : "Business submitted successfully for admin approval."
      );
    } catch (e2) {
      setError(e2.message);
    } finally {
      setSaving(false);
    }
  }

  // ====================================================
  // PRODUCT MANAGEMENT
  // ====================================================

  async function openProducts(b) {
    setSelectedBusiness(b);
    setProducts([]);
    setShowProductForm(false);
    setEditingProduct(null);
    setError("");

    try {
      const result = await api(
        `/${b.id}/products`
      );

      setProducts(
        (result.products || []).map(normalizeProduct)
      );
    } catch (e) {
      setError(e.message);
    }
  }

  function startNewProduct() {
    setEditingProduct(null);

    setProductForm({
      ...EMPTY_PRODUCT,
    });

    setProductImage(null);
    setShowProductForm(true);
  }

  function startEditProduct(p) {
    setEditingProduct(p.id);

    setProductForm({
      productName: p.productName,
      category: p.category,
      description: p.description,
      price: String(p.price),
      stockQuantity: String(p.stockQuantity),
      isAvailable: p.isAvailable,
      productImage: p.productImage,
      sku: p.sku,
    });

    setProductImage(null);
    setShowProductForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (!selectedBusiness) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        ...productForm,

        price: Number(productForm.price),

        stockQuantity: Number(
          productForm.stockQuantity
        ),
      };

      if (productImage) {
        payload.productImage = await readImage(
          productImage
        );
      }

      const path = editingProduct
        ? `/products/${editingProduct}`
        : `/${selectedBusiness.id}/products`;

      await api(path, {
        method: editingProduct ? "PATCH" : "POST",
        body: payload,
      });

      setShowProductForm(false);
      setEditingProduct(null);
      setProductImage(null);
      setProductForm({ ...EMPTY_PRODUCT });

      const result = await api(
        `/${selectedBusiness.id}/products`
      );

      setProducts(
        (result.products || []).map(normalizeProduct)
      );

      setNotice(
        editingProduct
          ? "Product updated successfully."
          : "Product added successfully."
      );
    } catch (e2) {
      setError(e2.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(id) {
    if (
      !window.confirm(
        "Are you sure you want to delete this listing?"
      )
    ) {
      return;
    }

    try {
      await api(`/products/${id}`, {
        method: "DELETE",
      });

      setProducts((old) =>
        old.filter((p) => p.id !== id)
      );

      setNotice("Product deleted successfully.");
    } catch (e) {
      setError(e.message);
    }
  }

  async function toggleProduct(p) {
    if (
      !p.isAvailable &&
      p.stockQuantity <= 0
    ) {
      setError(
        "Add stock quantity before making this product available."
      );
      return;
    }

    try {
      const result = await api(
        `/products/${p.id}/availability`,
        {
          method: "PATCH",
          body: {
            available: !p.isAvailable,
          },
        }
      );

      setProducts((old) =>
        old.map((item) =>
          item.id === p.id
            ? normalizeProduct(result.product)
            : item
        )
      );

      setNotice("Availability updated.");
    } catch (e) {
      setError(e.message);
    }
  }

  // ====================================================
  // PUBLIC BUSINESS EXPLORER
  // ====================================================

  async function viewPublicBusiness(b) {
    setPublicSelected(b);
    setPublicProducts([]);
    setError("");

    try {
      const result = await api(
        `/public/${b.id}/products`
      );

      setPublicProducts(
        (result.products || []).map(normalizeProduct)
      );
    } catch (e) {
      setError(e.message);
    }
  }

  // ====================================================
  // ADMIN APPROVAL
  // ====================================================

  async function reviewBusiness(id, action) {
    try {
      let body = {};

      if (action === "reject") {
        const rejectionReason = window.prompt(
          "Enter the reason for rejecting this business:"
        );

        if (!rejectionReason?.trim()) return;

        body = { rejectionReason };
      }

      await api(
        `/admin/${id}/${action}`,
        {
          method: "PATCH",
          ...(action === "reject" ? { body } : {}),
        }
      );

      await Promise.all([
        loadPending(),
        loadMine(),
      ]);

      setNotice(
        action === "approve"
          ? "Business approved successfully."
          : "Business rejected successfully."
      );
    } catch (e) {
      setError(e.message);
    }
  }

  // ====================================================
  // REUSABLE FORM COMPONENTS
  // ====================================================

  const businessInput = (
    label,
    field,
    required = false,
    type = "text"
  ) => (
    <label className="biz-field">
      {label}
      {required ? " *" : ""}

      <input
        type={type}
        required={required}
        value={businessForm[field] || ""}
        onChange={(e) =>
          updateBusinessField(field, e.target.value)
        }
      />
    </label>
  );

  const contactInput = (
    label,
    field,
    type = "text"
  ) => (
    <label className="biz-field">
      {label}

      <input
        type={type}
        value={businessForm.contact[field] || ""}
        onChange={(e) =>
          updateContactField(field, e.target.value)
        }
      />
    </label>
  );

  // ====================================================
  // UI
  // ====================================================

  return (
    <section className="biz-wrap">

      <style>{`

        .biz-wrap {
          max-width: 1200px;
          margin: auto;
          padding: 22px;
          color: #25263a;
          font-family: inherit;
        }

        .biz-wrap * {
          box-sizing: border-box;
        }

        .biz-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 20px;
        }

        .biz-head h2 {
          margin: 0;
          font-size: 25px;
        }

        .biz-muted {
          color: #77798a;
          line-height: 1.6;
        }

        .biz-tabs,
        .biz-actions,
        .biz-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          align-items: center;
        }

        .biz-wrap button {
          border: 0;
          border-radius: 9px;
          padding: 10px 15px;
          cursor: pointer;
          font-weight: 650;
          background: #eeedfa;
          color: #493b91;
          transition: 0.2s;
        }

        .biz-wrap button:hover {
          opacity: 0.85;
        }

        .biz-wrap button.primary {
          background: #5847bd;
          color: white;
        }

        .biz-wrap button.danger {
          background: #ffe7e7;
          color: #ad3030;
        }

        .biz-wrap button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .biz-panel {
          background: white;
          border: 1px solid #e7e7ef;
          border-radius: 15px;
          padding: 20px;
          margin-bottom: 18px;
        }

        .biz-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
        }

        .biz-stat {
          padding: 17px;
          background: #f5f4fc;
          border-radius: 11px;
          color: #555;
        }

        .biz-stat b {
          display: block;
          margin-top: 7px;
          font-size: 26px;
          color: #30276b;
        }

        .biz-grid {
          display: grid;
          grid-template-columns:
            repeat(auto-fill, minmax(240px, 1fr));
          gap: 15px;
          margin-top: 17px;
        }

        .biz-card {
          border: 1px solid #e4e5ed;
          border-radius: 13px;
          padding: 15px;
          min-width: 0;
          background: #fff;
        }

        .biz-card h3 {
          margin: 10px 0;
          overflow-wrap: anywhere;
        }

        .biz-card p {
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .biz-logo {
          width: 85px;
          height: 85px;
          object-fit: contain;
          border-radius: 10px;
          background: #f7f7fa;
        }

        .biz-product-img {
          width: 100%;
          height: 165px;
          object-fit: contain;
          border-radius: 10px;
          background: #f7f7fa;
        }

        .biz-status {
          display: inline-block;
          padding: 5px 11px;
          border-radius: 20px;
          font-size: 12px;
          background: #fff1cc;
          color: #795800;
          margin: 5px 0 12px;
        }

        .biz-status.good {
          background: #dff6e7;
          color: #206b3e;
        }

        .biz-status.bad {
          background: #ffe4e4;
          color: #a32b2b;
        }

        .biz-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-top: 20px;
          padding: 17px;
          background: #fafaff;
          border: 1px solid #e8e7f0;
          border-radius: 12px;
        }

        .biz-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          font-weight: 600;
          font-size: 14px;
        }

        .biz-field input,
        .biz-field select,
        .biz-field textarea {
          width: 100%;
          padding: 11px;
          border: 1px solid #d5d6e1;
          border-radius: 8px;
          font: inherit;
          background: white;
          color: #25263a;
        }

        .biz-field textarea {
          min-height: 95px;
          resize: vertical;
        }

        .biz-full {
          grid-column: 1 / -1;
        }

        .biz-check {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 9px;
        }

        .biz-check input {
          width: auto;
        }

        .biz-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }

        .biz-alert {
          padding: 12px 15px;
          border-radius: 9px;
          margin-bottom: 13px;
          background: #fff0f0;
          color: #9b2525;
          overflow-wrap: anywhere;
        }

        .biz-notice {
          background: #e7f8ec;
          color: #20623a;
        }

        .biz-empty {
          text-align: center;
          padding: 35px 15px;
          color: #777;
          border: 1px dashed #ccc;
          border-radius: 11px;
          margin-top: 15px;
        }

        .biz-contact {
          background: #f7f7fb;
          border-radius: 9px;
          padding: 10px;
          font-size: 13px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .biz-toolbar input,
        .biz-toolbar select {
          padding: 10px;
          border: 1px solid #d5d6e1;
          border-radius: 8px;
          min-width: 150px;
        }

        @media(max-width: 700px) {
          .biz-wrap {
            padding: 10px;
          }

          .biz-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .biz-form {
            grid-template-columns: 1fr;
          }

          .biz-full {
            grid-column: auto;
          }

          .biz-head h2 {
            font-size: 21px;
          }
        }

      `}</style>

      {/* ===========================================
          HEADER
      =========================================== */}

      <div className="biz-head">

        <div>
          <h2>CampusConnect · Business</h2>

          <p className="biz-muted">
            Manage business profiles, products and services.
          </p>
        </div>

        <div className="biz-tabs">

          <button
            className={tab === "mine" ? "primary" : ""}
            onClick={() => setTab("mine")}
          >
            My Business
          </button>

          <button
            className={tab === "explore" ? "primary" : ""}
            onClick={() => {
              setTab("explore");
              loadPublic().catch((e) =>
                setError(e.message)
              );
            }}
          >
            Explore
          </button>

          {isAdmin && (
            <button
              className={tab === "admin" ? "primary" : ""}
              onClick={() => {
                setTab("admin");
                loadPending().catch((e) =>
                  setError(e.message)
                );
              }}
            >
              Admin
            </button>
          )}

          <button onClick={refresh}>
            Refresh
          </button>

        </div>
      </div>

      {/* ===========================================
          ALERTS
      =========================================== */}

      {error && (
        <div className="biz-alert" role="alert">
          {error}

          <button onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="biz-alert biz-notice" role="status">
          {notice}

          <button onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      )}

      {!token && (
        <div className="biz-alert">
          Authentication token not found.
          Please log in again.
        </div>
      )}

      {/* ===========================================
          LOADING
      =========================================== */}

      {loading ? (
        <div className="biz-panel biz-empty">
          Loading business data...
        </div>
      ) : (

        <>

          {/* =======================================
              MY BUSINESS TAB
          ======================================= */}

          {tab === "mine" && (

            <>

              {/* STATISTICS */}

              <div className="biz-panel">

                <div className="biz-stats">

                  <div className="biz-stat">
                    Total Businesses
                    <b>{stats.total}</b>
                  </div>

                  <div className="biz-stat">
                    Approved
                    <b>{stats.approved}</b>
                  </div>

                  <div className="biz-stat">
                    Pending
                    <b>{stats.pending}</b>
                  </div>

                  <div className="biz-stat">
                    Rejected
                    <b>{stats.rejected}</b>
                  </div>

                </div>

              </div>

              {/* BUSINESS PROFILES */}

              <div className="biz-panel">

                <div className="biz-row">

                  <div>
                    <h3>My Business Profiles</h3>

                    <p className="biz-muted">
                      New and edited profiles require
                      admin approval before public display.
                    </p>
                  </div>

                  <button
                    className="primary"
                    onClick={openNewBusinessForm}
                  >
                    + Create Business
                  </button>

                </div>

                {/* BUSINESS FORM */}

                {showBusinessForm && (

                  <form
                    className="biz-form"
                    onSubmit={saveBusiness}
                  >

                    <h3 className="biz-full">
                      {editingBusiness
                        ? "Edit Business Profile"
                        : "Create Business Profile"}
                    </h3>

                    {businessInput(
                      "Business Name",
                      "businessName",
                      true
                    )}

                    <label className="biz-field">
                      Category *

                      <select
                        required
                        value={businessForm.category}
                        onChange={(e) =>
                          updateBusinessField(
                            "category",
                            e.target.value
                          )
                        }
                      >
                        <option value="">
                          Select Category
                        </option>

                        {[
                          "Food & Beverage",
                          "Fashion",
                          "Technology",
                          "Education",
                          "Services",
                          "Retail",
                          "Stationery",
                          "Other",
                        ].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="biz-field biz-full">
                      Business Description

                      <textarea
                        value={businessForm.description}
                        onChange={(e) =>
                          updateBusinessField(
                            "description",
                            e.target.value
                          )
                        }
                      />
                    </label>

                    <h3 className="biz-full">
                      Contact Information
                    </h3>

                    {contactInput(
                      "Phone Number",
                      "phone"
                    )}

                    {contactInput(
                      "Email Address",
                      "email",
                      "email"
                    )}

                    {businessInput(
                      "Business Address",
                      "address"
                    )}

                    {businessInput(
                      "Website",
                      "website",
                      false,
                      "url"
                    )}

                    {businessInput(
                      "Operating Hours",
                      "operatingHours"
                    )}

                    <label className="biz-field biz-full">
                      Business Logo

                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setBusinessLogo(
                            e.target.files?.[0] || null
                          )
                        }
                      />

                      <small className="biz-muted">
                        Maximum image size: 2 MB
                      </small>
                    </label>

                    <div className="biz-actions biz-full">

                      <button
                        className="primary"
                        disabled={saving}
                      >
                        {saving
                          ? "Saving..."
                          : "Save Business"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowBusinessForm(false);
                          setEditingBusiness(null);
                        }}
                      >
                        Cancel
                      </button>

                    </div>

                  </form>

                )}

                {/* BUSINESS CARDS */}

                {!showBusinessForm && (

                  businesses.length ? (

                    <div className="biz-grid">

                      {businesses.map((b) => (

                        <article
                          className="biz-card"
                          key={b.id}
                        >

                          {b.logo && (
                            <img
                              className="biz-logo"
                              src={getImageUrl(b.logo)}
                              alt={`${b.businessName} logo`}
                            />
                          )}

                          <h3>{b.businessName}</h3>

                          <p>{b.category}</p>

                          <p className="biz-muted">
                            {b.description}
                          </p>

                          <div className="biz-contact">

                            <div>
                              <strong>Phone:</strong>{" "}
                              {b.contact.phone || "—"}
                            </div>

                            <div>
                              <strong>Email:</strong>{" "}
                              {b.contact.email || "—"}
                            </div>

                            <div>
                              <strong>Address:</strong>{" "}
                              {b.address || "—"}
                            </div>

                            <div>
                              <strong>Website:</strong>{" "}
                              {b.website || "—"}
                            </div>

                          </div>

                          <p>
                            <strong>Hours:</strong>{" "}
                            {b.operatingHours || "—"}
                          </p>

                          <span
                            className={`biz-status ${
                              b.status === "approved"
                                ? "good"
                                : b.status === "rejected"
                                ? "bad"
                                : ""
                            }`}
                          >
                            {b.status}
                          </span>

                          {b.rejectionReason && (
                            <p className="biz-alert">
                              Reason: {b.rejectionReason}
                            </p>
                          )}

                          <div className="biz-actions">

                            <button
                              onClick={() =>
                                startEditBusiness(b)
                              }
                            >
                              Edit
                            </button>

                            <button
                              onClick={() =>
                                openProducts(b)
                              }
                            >
                              Manage Listings
                            </button>

                          </div>

                        </article>

                      ))}

                    </div>

                  ) : (

                    <div className="biz-empty">
                      You have not created a business
                      profile yet.
                    </div>

                  )

                )}

              </div>

              {/* ===================================
                  PRODUCT MANAGEMENT
              =================================== */}

              {selectedBusiness && (

                <div className="biz-panel">

                  <div className="biz-row">

                    <div>
                      <h3>
                        Products / Services ·{" "}
                        {selectedBusiness.businessName}
                      </h3>

                      <p className="biz-muted">
                        Manage price, images, quantity
                        and availability.
                      </p>
                    </div>

                    <button
                      className="primary"
                      disabled={
                        selectedBusiness.status !== "approved"
                      }
                      onClick={startNewProduct}
                    >
                      + Add Listing
                    </button>

                  </div>

                  {selectedBusiness.status !== "approved" && (

                    <div className="biz-alert">
                      Your business must be approved
                      before you can add products.
                    </div>

                  )}

                  {/* PRODUCT FORM */}

                  {showProductForm && (

                    <form
                      className="biz-form"
                      onSubmit={saveProduct}
                    >

                      <h3 className="biz-full">
                        {editingProduct
                          ? "Edit Product"
                          : "Add New Product"}
                      </h3>

                      <label className="biz-field biz-full">
                        Product Name *

                        <input
                          required
                          maxLength={150}
                          value={productForm.productName}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              productName: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field">
                        Category

                        <input
                          maxLength={100}
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              category: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field">
                        Price

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={productForm.price}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              price: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field">
                        Stock Quantity

                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={productForm.stockQuantity}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              stockQuantity: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field">
                        SKU

                        <input
                          maxLength={80}
                          value={productForm.sku}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              sku: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field biz-full">
                        Description

                        <textarea
                          value={productForm.description}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              description: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="biz-field biz-full">
                        Product Image

                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setProductImage(
                              e.target.files?.[0] || null
                            )
                          }
                        />

                        <small className="biz-muted">
                          Maximum image size: 2 MB
                        </small>
                      </label>

                      {productForm.productImage && (
                        <div className="biz-full">
                          <img
                            className="biz-logo"
                            src={getImageUrl(
                              productForm.productImage
                            )}
                            alt="Current product"
                          />
                        </div>
                      )}

                      <label className="biz-check biz-full">
                        <input
                          type="checkbox"
                          checked={Boolean(
                            productForm.isAvailable
                          )}
                          onChange={(e) =>
                            setProductForm((v) => ({
                              ...v,
                              isAvailable: e.target.checked,
                            }))
                          }
                        />

                        Available to customers
                      </label>

                      <div className="biz-actions biz-full">

                        <button
                          className="primary"
                          disabled={saving}
                        >
                          {saving
                            ? "Saving..."
                            : "Save Product"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowProductForm(false);
                            setEditingProduct(null);
                          }}
                        >
                          Cancel
                        </button>

                      </div>

                    </form>

                  )}

                  {/* PRODUCT CARDS */}

                  {products.length ? (

                    <div className="biz-grid">

                      {products.map((p) => (

                        <article
                          className="biz-card"
                          key={p.id}
                        >

                          {p.productImage && (
                            <img
                              className="biz-product-img"
                              src={getImageUrl(p.productImage)}
                              alt={p.productName}
                            />
                          )}

                          <h3>{p.productName}</h3>

                          <p>
                            Category: {p.category || "—"}
                          </p>

                          <p>
                            {p.description}
                          </p>

                          <p>
                            <strong>Price:</strong>{" "}
                            {p.price}
                          </p>

                          <p>
                            <strong>Stock:</strong>{" "}
                            {p.stockQuantity}
                          </p>

                          <span
                            className={`biz-status ${
                              p.isAvailable ? "good" : "bad"
                            }`}
                          >
                            {p.stockQuantity <= 0
                              ? "Out of Stock"
                              : p.isAvailable
                              ? "Available"
                              : "Unavailable"}
                          </span>

                          <div className="biz-actions">

                            <button
                              onClick={() =>
                                startEditProduct(p)
                              }
                            >
                              Edit
                            </button>

                            <button
                              onClick={() =>
                                toggleProduct(p)
                              }
                            >
                              {p.isAvailable
                                ? "Mark Unavailable"
                                : "Mark Available"}
                            </button>

                            <button
                              className="danger"
                              onClick={() =>
                                removeProduct(p.id)
                              }
                            >
                              Delete
                            </button>

                          </div>

                        </article>

                      ))}

                    </div>

                  ) : (

                    <div className="biz-empty">
                      No products have been added yet.
                    </div>

                  )}

                </div>

              )}

            </>

          )}

          {/* =========================================
              EXPLORE TAB
          ========================================= */}

          {tab === "explore" && (

            <div className="biz-panel">

              <div className="biz-row">

                <div>
                  <h3>Explore Approved Businesses</h3>

                  <p className="biz-muted">
                    Discover businesses and their products.
                  </p>
                </div>

                <div className="biz-toolbar">

                  <input
                    placeholder="Search businesses..."
                    value={search}
                    onChange={(e) =>
                      setSearch(e.target.value)
                    }
                  />

                  <select
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(e.target.value)
                    }
                  >
                    <option value="">All Categories</option>

                    {[
                      ...new Set(
                        publicBusinesses.map((b) => b.category)
                      ),
                    ]
                      .filter(Boolean)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>

                  <button
                    className="primary"
                    onClick={() =>
                      loadPublic().catch((e) =>
                        setError(e.message)
                      )
                    }
                  >
                    Search
                  </button>

                </div>

              </div>

              {publicSelected ? (

                <>

                  <button
                    onClick={() => {
                      setPublicSelected(null);
                      setPublicProducts([]);
                    }}
                  >
                    ← Back to Businesses
                  </button>

                  <div className="biz-card" style={{ marginTop: 15 }}>

                    {publicSelected.logo && (
                      <img
                        className="biz-logo"
                        src={getImageUrl(publicSelected.logo)}
                        alt="Business logo"
                      />
                    )}

                    <h2>{publicSelected.businessName}</h2>

                    <p>{publicSelected.category}</p>

                    <p>
                      {publicSelected.description}
                    </p>

                    <div className="biz-contact">

                      <div>
                        <strong>Phone:</strong>{" "}
                        {publicSelected.contact.phone || "—"}
                      </div>

                      <div>
                        <strong>Email:</strong>{" "}
                        {publicSelected.contact.email || "—"}
                      </div>

                      <div>
                        <strong>Address:</strong>{" "}
                        {publicSelected.address || "—"}
                      </div>

                      <div>
                        <strong>Website:</strong>{" "}
                        {publicSelected.website || "—"}
                      </div>

                    </div>

                  </div>

                  <h3>Available Products</h3>

                  {publicProducts.length ? (

                    <div className="biz-grid">

                      {publicProducts.map((p) => (

                        <article
                          className="biz-card"
                          key={p.id}
                        >

                          {p.productImage && (
                            <img
                              className="biz-product-img"
                              src={getImageUrl(p.productImage)}
                              alt={p.productName}
                            />
                          )}

                          <h3>{p.productName}</h3>

                          <p>{p.category}</p>

                          <p>{p.description}</p>

                          <p>
                            <strong>Price:</strong>{" "}
                            {p.price}
                          </p>

                          <span className="biz-status good">
                            Available · {p.stockQuantity} in stock
                          </span>

                        </article>

                      ))}

                    </div>

                  ) : (

                    <div className="biz-empty">
                      No available products found.
                    </div>

                  )}

                </>

              ) : (

                publicBusinesses.length ? (

                  <div className="biz-grid">

                    {publicBusinesses.map((b) => (

                      <article
                        className="biz-card"
                        key={b.id}
                      >

                        {b.logo && (
                          <img
                            className="biz-logo"
                            src={getImageUrl(b.logo)}
                            alt={`${b.businessName} logo`}
                          />
                        )}

                        <h3>{b.businessName}</h3>

                        <p>{b.category}</p>

                        <p>{b.description}</p>

                        <p className="biz-muted">
                          {b.address}
                        </p>

                        <button
                          className="primary"
                          onClick={() =>
                            viewPublicBusiness(b)
                          }
                        >
                          View Products
                        </button>

                      </article>

                    ))}

                  </div>

                ) : (

                  <div className="biz-empty">
                    No approved businesses found.
                  </div>

                )

              )}

            </div>

          )}

          {/* =========================================
              ADMIN APPROVAL
          ========================================= */}

          {tab === "admin" && isAdmin && (

            <div className="biz-panel">

              <h3>Business Approval Queue</h3>

              <p className="biz-muted">
                Review and approve business profiles.
              </p>

              {pendingBusinesses.length ? (

                <div className="biz-grid">

                  {pendingBusinesses.map((b) => (

                    <article
                      className="biz-card"
                      key={b.id}
                    >

                      {b.logo && (
                        <img
                          className="biz-logo"
                          src={getImageUrl(b.logo)}
                          alt="Business logo"
                        />
                      )}

                      <h3>{b.businessName}</h3>

                      <p>{b.category}</p>

                      <p>{b.description}</p>

                      <div className="biz-contact">

                        <div>
                          <strong>Phone:</strong>{" "}
                          {b.contact.phone || "—"}
                        </div>

                        <div>
                          <strong>Email:</strong>{" "}
                          {b.contact.email || "—"}
                        </div>

                        <div>
                          <strong>Address:</strong>{" "}
                          {b.address || "—"}
                        </div>

                      </div>

                      <div className="biz-actions">

                        <button
                          className="primary"
                          onClick={() =>
                            reviewBusiness(b.id, "approve")
                          }
                        >
                          Approve
                        </button>

                        <button
                          className="danger"
                          onClick={() =>
                            reviewBusiness(b.id, "reject")
                          }
                        >
                          Reject
                        </button>

                      </div>

                    </article>

                  ))}

                </div>

              ) : (

                <div className="biz-empty">
                  No pending business approvals.
                </div>

              )}

            </div>

          )}

        </>

      )}

    </section>
  );
}