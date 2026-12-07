import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

const API_ROOT = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:1798/api"
).replace(/\/+$/, "");

const API = /\/business$/i.test(API_ROOT)
  ? API_ROOT
  : `${API_ROOT}/business`;

const SERVER_ORIGIN = API_ROOT.replace(/\/api$/i, "");

function getToken(auth) {
  if (typeof auth === "string") return auth;

  if (auth?.token) return auth.token;
  if (auth?.accessToken) return auth.accessToken;
  if (auth?.user?.token) return auth.user.token;

  if (typeof window === "undefined") return "";

  for (const key of [
    "token",
    "accessToken",
    "jwt",
    "authToken",
  ]) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  for (const key of ["auth", "user", "currentUser"]) {
    try {
      const value = JSON.parse(
        localStorage.getItem(key) || "null"
      );

      if (value?.token) return value.token;
      if (value?.accessToken) return value.accessToken;
    } catch {
      // Ignore invalid storage data
    }
  }

  return "";
}

function imageUrl(value) {
  if (!value) return "";

  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value;
  }

  return `${SERVER_ORIGIN}/${String(value).replace(/^\/+/, "")}`;
}

function getId(item) {
  return item?._id || item?.id || "";
}

export default function ModuleTwo({ auth }) {
  const [token, setToken] = useState(() => getToken(auth));

  const [tab, setTab] = useState("discover");
  const [kind, setKind] = useState("business");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("0");

  const [businesses, setBusinesses] = useState([]);
  const [products, setProducts] = useState([]);

  const [inquiries, setInquiries] = useState([]);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [reply, setReply] = useState("");

  const [reviews, setReviews] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState("");

  const [reviewForm, setReviewForm] = useState({
    orderId: "",
    businessId: "",
    productId: "",
    rating: 5,
    comment: "",
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setToken(getToken(auth));
  }, [auth]);

  const request = useCallback(async (path, options = {}) => {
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

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers,
      body,
      credentials: "include",
    });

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
        data.error ||
        `Request failed (${response.status})`
      );
    }

    return data;
  }, [token]);

  // =====================================
  // DISCOVERY
  // =====================================

  const discover = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (category.trim()) {
        params.set("category", category.trim());
      }

      params.set("minRating", minRating);

      if (kind === "product") {
        if (minPrice !== "") {
          params.set("minPrice", minPrice);
        }

        if (maxPrice !== "") {
          params.set("maxPrice", maxPrice);
        }
      }

      const endpoint =
        kind === "business"
          ? "/discover/businesses"
          : "/discover/products";

      const result = await request(
        `${endpoint}?${params.toString()}`
      );

      if (kind === "business") {
        setBusinesses(result.businesses || []);
      } else {
        setProducts(result.products || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [
    request,
    search,
    category,
    minPrice,
    maxPrice,
    minRating,
    kind,
  ]);

  // =====================================
  // INQUIRIES
  // =====================================

  const loadInquiries = useCallback(async (type) => {
    setLoading(true);
    setError("");

    try {
      const result = await request(
        type === "inbox"
          ? "/inquiries/inbox"
          : "/inquiries/my"
      );

      setInquiries(result.inquiries || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  async function sendInquiry(businessId, productId = "") {
    if (!businessId) {
      setError("Business information is missing.");
      return;
    }

    const message = window.prompt(
      "Write your inquiry:"
    );

    if (!message?.trim()) return;

    try {
      await request("/inquiries", {
        method: "POST",
        body: {
          businessId,
          ...(productId ? { productId } : {}),
          subject: "Business Inquiry",
          message: message.trim(),
        },
      });

      setNotice("Inquiry sent successfully.");
      await loadInquiries("my");
    } catch (e) {
      setError(e.message);
    }
  }

  async function openThread(id) {
    setError("");

    try {
      const result = await request(
        `/inquiries/${id}`
      );

      setSelectedInquiry(result.inquiry);
      setReply("");
    } catch (e) {
      setError(e.message);
    }
  }

  async function sendReply() {
    if (!selectedInquiry || !reply.trim()) return;

    setSaving(true);
    setError("");

    try {
      const result = await request(
        `/inquiries/${getId(selectedInquiry)}/replies`,
        {
          method: "POST",
          body: {
            message: reply.trim(),
          },
        }
      );

      setSelectedInquiry(result.inquiry);
      setReply("");
      setNotice("Reply sent successfully.");

      await loadInquiries(
        tab === "inbox" ? "inbox" : "my"
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function closeThread() {
    if (!selectedInquiry) return;

    if (!window.confirm("Close this inquiry?")) {
      return;
    }

    try {
      await request(
        `/inquiries/${getId(selectedInquiry)}/close`,
        { method: "PATCH" }
      );

      setSelectedInquiry(null);
      setNotice("Inquiry closed.");

      await loadInquiries(
        tab === "inbox" ? "inbox" : "my"
      );
    } catch (e) {
      setError(e.message);
    }
  }

  // =====================================
  // REVIEWS
  // =====================================

  const loadReviews = useCallback(async (businessId) => {
    if (!businessId) return;

    setLoading(true);
    setError("");
    setSelectedBusiness(businessId);

    try {
      const result = await request(
        `/reviews/business/${businessId}`
      );

      setReviews(result.reviews || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  async function submitReview(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      const businessId = reviewForm.businessId;

      const result = await request("/reviews", {
        method: "POST",
        body: {
          orderId: reviewForm.orderId.trim(),
          businessId,
          ...(reviewForm.productId
            ? { productId: reviewForm.productId.trim() }
            : {}),
          rating: Number(reviewForm.rating),
          comment: reviewForm.comment.trim(),
        },
      });

      setNotice(
        `Review submitted successfully. Average rating: ${
          result.averageRating ?? "Updated"
        }`
      );

      setReviewForm({
        orderId: "",
        businessId: "",
        productId: "",
        rating: 5,
        comment: "",
      });

      await loadReviews(businessId);
      await discover();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // TAB LOADING
  // =====================================

  useEffect(() => {
    if (!token) return;

    if (tab === "discover") {
      discover();
    }

    if (tab === "my-inquiries") {
      loadInquiries("my");
    }

    if (tab === "inbox") {
      loadInquiries("inbox");
    }
  }, [
    token,
    tab,
    discover,
    loadInquiries,
  ]);

  // =====================================
  // UI
  // =====================================

  const buttonClass =
    "rounded-lg px-4 py-2 font-semibold transition hover:opacity-80";

  const primaryClass =
    `${buttonClass} bg-violet-700 text-white`;

  const normalClass =
    `${buttonClass} bg-violet-100 text-violet-800`;

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-violet-500";

  const cardClass =
    "min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm";

  return (
    <section className="mt-6 space-y-5 rounded-2xl bg-white p-4 text-slate-800 shadow-sm sm:p-6">

      <style>{`
        .m2-grid {
          display:grid;
          grid-template-columns:repeat(auto-fill,minmax(230px,1fr));
          gap:15px;
        }
        .m2-muted { color:#74798b; }
        .m2-image {
          width:100%;
          height:150px;
          object-fit:contain;
          border-radius:9px;
          background:#f5f5f8;
          margin-bottom:12px;
        }
        .m2-message {
          padding:12px;
          border-radius:10px;
          overflow-wrap:anywhere;
        }
      `}</style>

      <header>
        <h2 className="text-2xl font-bold">
          Business Discovery & Community
        </h2>

        <p className="m2-muted mt-1">
          Discover businesses, contact owners and share your experience.
        </p>
      </header>

      {!token && (
        <div className="rounded-lg bg-amber-50 p-3 text-amber-800">
          Login is required for this feature.
        </div>
      )}

      {/* NAVIGATION */}

      <nav className="flex flex-wrap gap-2">
        {[
          ["discover", "Discover"],
          ["my-inquiries", "My Inquiries"],
          ["inbox", "Owner Inbox"],
          ["reviews", "Reviews"],
        ].map(([value, label]) => (
          <button
            key={value}
            className={
              tab === value ? primaryClass : normalClass
            }
            onClick={() => {
              setTab(value);
              setSelectedInquiry(null);
              setError("");
              setNotice("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* ALERTS */}

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
          <button
            className="ml-3 underline"
            onClick={() => setError("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-lg bg-green-50 p-3 text-green-700">
          {notice}
          <button
            className="ml-3 underline"
            onClick={() => setNotice("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {loading && (
        <p className="m2-muted">Loading...</p>
      )}

      {/* DISCOVERY */}

      {tab === "discover" && (
        <div className="space-y-5">

          <div className="flex flex-wrap gap-2">
            <button
              className={
                kind === "business"
                  ? primaryClass
                  : normalClass
              }
              onClick={() => setKind("business")}
            >
              Businesses
            </button>

            <button
              className={
                kind === "product"
                  ? primaryClass
                  : normalClass
              }
              onClick={() => setKind("product")}
            >
              Products
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            <input
              className={inputClass}
              placeholder="Search keyword"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <input
              className={inputClass}
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />

            {kind === "product" && (
              <>
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  placeholder="Minimum price"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />

                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  placeholder="Maximum price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </>
            )}

            <select
              className={inputClass}
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
            >
              <option value="0">All ratings</option>
              <option value="1">1+ Stars</option>
              <option value="2">2+ Stars</option>
              <option value="3">3+ Stars</option>
              <option value="4">4+ Stars</option>
              <option value="5">5 Stars</option>
            </select>

          </div>

          <button
            className={primaryClass}
            onClick={discover}
            disabled={loading}
          >
            Search
          </button>

          <div className="m2-grid">

            {kind === "business" &&
              businesses.map((b) => (
                <article
                  className={cardClass}
                  key={getId(b)}
                >
                  {b.logo && (
                    <img
                      className="m2-image"
                      src={imageUrl(b.logo)}
                      alt={b.businessName}
                    />
                  )}

                  <h3 className="text-lg font-bold">
                    {b.businessName}
                  </h3>

                  <p className="m2-muted">
                    {b.category}
                  </p>

                  <p className="mt-2">
                    {b.description}
                  </p>

                  <p className="mt-2 font-semibold">
                    ⭐ {Number(b.averageRating || 0).toFixed(1)}
                    {" "}({b.ratingCount || 0} reviews)
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">

                    <button
                      className={primaryClass}
                      onClick={() => sendInquiry(getId(b))}
                    >
                      Contact Owner
                    </button>

                    <button
                      className={normalClass}
                      onClick={() => {
                        setReviewForm((v) => ({
                          ...v,
                          businessId: getId(b),
                        }));

                        setSelectedBusiness(getId(b));
                        setTab("reviews");
                        loadReviews(getId(b));
                      }}
                    >
                      View Reviews
                    </button>

                  </div>
                </article>
              ))}

            {kind === "product" &&
              products.map((p) => (
                <article
                  className={cardClass}
                  key={getId(p)}
                >
                  {p.productImage && (
                    <img
                      className="m2-image"
                      src={imageUrl(p.productImage)}
                      alt={p.productName}
                    />
                  )}

                  <h3 className="font-bold">
                    {p.productName}
                  </h3>

                  <p className="m2-muted">
                    {p.business?.businessName || ""}
                  </p>

                  <p className="mt-2">
                    {p.description}
                  </p>

                  <p className="mt-2 font-semibold">
                    Price: {p.price}
                  </p>

                  <button
                    className={`${primaryClass} mt-3`}
                    onClick={() =>
                      sendInquiry(
                        getId(p.business),
                        getId(p)
                      )
                    }
                  >
                    Ask Owner
                  </button>
                </article>
              ))}

          </div>

          {!loading &&
            !(kind === "business"
              ? businesses.length
              : products.length) && (
              <div className="rounded-xl border border-dashed p-8 text-center m2-muted">
                No results found.
              </div>
            )}

        </div>
      )}

      {/* INQUIRIES */}

      {(tab === "my-inquiries" || tab === "inbox") && (
        <div className="grid gap-5 lg:grid-cols-2">

          <div className="space-y-3">

            <div className="flex items-center justify-between">
              <h3 className="font-bold">
                {tab === "inbox"
                  ? "Owner Inbox"
                  : "My Inquiries"}
              </h3>

              <button
                className={normalClass}
                onClick={() =>
                  loadInquiries(
                    tab === "inbox" ? "inbox" : "my"
                  )
                }
              >
                Refresh
              </button>
            </div>

            {inquiries.map((item) => (
              <button
                key={getId(item)}
                onClick={() => openThread(getId(item))}
                className={`${cardClass} block w-full text-left`}
              >
                <strong>
                  {item.subject || "Business Inquiry"}
                </strong>

                <p className="m2-muted">
                  {item.business?.businessName || ""}
                </p>

                <p className="mt-2 text-sm">
                  {item.messages?.at(-1)?.message || ""}
                </p>

                <small>{item.status}</small>
              </button>
            ))}

            {!inquiries.length && (
              <p className="m2-muted">
                No inquiries found.
              </p>
            )}

          </div>

          <div className={`${cardClass} space-y-4`}>

            <h3 className="font-bold">
              Conversation Thread
            </h3>

            {!selectedInquiry ? (
              <p className="m2-muted">
                Select an inquiry to view the conversation.
              </p>
            ) : (
              <>
                <h4 className="font-semibold">
                  {selectedInquiry.subject}
                </h4>

                <div className="max-h-80 space-y-3 overflow-y-auto">

                  {selectedInquiry.messages?.map(
                    (message, index) => (
                      <div
                        key={message._id || index}
                        className={`m2-message ${
                          message.senderRole === "owner"
                            ? "bg-violet-50"
                            : "bg-slate-100"
                        }`}
                      >
                        <p className="text-xs font-bold uppercase">
                          {message.senderRole}
                        </p>

                        <p>{message.message}</p>

                        <small className="m2-muted">
                          {message.sentAt
                            ? new Date(message.sentAt).toLocaleString()
                            : ""}
                        </small>
                      </div>
                    )
                  )}

                </div>

                {selectedInquiry.status === "open" && (
                  <>
                    <textarea
                      className={inputClass}
                      rows="3"
                      placeholder="Write a reply..."
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                    />

                    <div className="flex flex-wrap gap-2">

                      <button
                        className={primaryClass}
                        onClick={sendReply}
                        disabled={saving || !reply.trim()}
                      >
                        Send Reply
                      </button>

                      <button
                        className={normalClass}
                        onClick={closeThread}
                      >
                        Close Inquiry
                      </button>

                    </div>
                  </>
                )}

                {selectedInquiry.status === "closed" && (
                  <p className="m2-muted">
                    This conversation is closed.
                  </p>
                )}
              </>
            )}

          </div>
        </div>
      )}

      {/* REVIEWS */}

      {tab === "reviews" && (
        <div className="space-y-5">

          <h3 className="text-xl font-bold">
            Business Ratings & Reviews
          </h3>

          <form
            className={`${cardClass} grid gap-3 sm:grid-cols-2`}
            onSubmit={submitReview}
          >

            <input
              className={inputClass}
              required
              placeholder="Completed Order ID"
              value={reviewForm.orderId}
              onChange={(e) =>
                setReviewForm((v) => ({
                  ...v,
                  orderId: e.target.value,
                }))
              }
            />

            <input
              className={inputClass}
              required
              placeholder="Business ID"
              value={reviewForm.businessId}
              onChange={(e) =>
                setReviewForm((v) => ({
                  ...v,
                  businessId: e.target.value,
                }))
              }
            />

            <input
              className={inputClass}
              placeholder="Product ID (optional)"
              value={reviewForm.productId}
              onChange={(e) =>
                setReviewForm((v) => ({
                  ...v,
                  productId: e.target.value,
                }))
              }
            />

            <select
              className={inputClass}
              value={reviewForm.rating}
              onChange={(e) =>
                setReviewForm((v) => ({
                  ...v,
                  rating: Number(e.target.value),
                }))
              }
            >
              {[5, 4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} Stars
                </option>
              ))}
            </select>

            <textarea
              className={`${inputClass} sm:col-span-2`}
              rows="3"
              maxLength="1000"
              placeholder="Write your review..."
              value={reviewForm.comment}
              onChange={(e) =>
                setReviewForm((v) => ({
                  ...v,
                  comment: e.target.value,
                }))
              }
            />

            <button
              className={`${primaryClass} sm:col-span-2`}
              type="submit"
              disabled={saving}
            >
              {saving ? "Submitting..." : "Submit Review"}
            </button>

          </form>

          <div className="flex flex-wrap gap-2">

            <input
              className={`${inputClass} max-w-md`}
              placeholder="Business ID"
              value={selectedBusiness}
              onChange={(e) =>
                setSelectedBusiness(e.target.value)
              }
            />

            <button
              className={normalClass}
              onClick={() => loadReviews(selectedBusiness)}
            >
              Load Reviews
            </button>

          </div>

          <div className="space-y-3">

            {reviews.map((review) => (
              <article
                className={cardClass}
                key={getId(review)}
              >
                <p className="font-semibold">
                  {"⭐".repeat(
                    Math.max(0, Math.min(5, Number(review.rating) || 0))
                  )}
                </p>

                <p className="mt-2">
                  {review.comment || "No written comment."}
                </p>

                <small className="m2-muted">
                  {review.buyer?.name || "Customer"}
                  {" · "}
                  {review.createdAt
                    ? new Date(review.createdAt).toLocaleDateString()
                    : ""}
                </small>
              </article>
            ))}

            {!reviews.length && (
              <p className="m2-muted">
                No reviews loaded.
              </p>
            )}

          </div>
        </div>
      )}

    </section>
  );
} 