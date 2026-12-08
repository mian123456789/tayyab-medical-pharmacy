import { useEffect, useState } from "react";
import api, { getError } from "../../api";
import { daysUntil, formatDate, formatPrice, toInputDate } from "../../utils";
import MedicineImage from "../../components/MedicineImage";

const emptyForm = {
  name: "",
  company: "",
  category: "General",
  description: "",
  image: "",
  price: "",
  quantity: "",
  batchNumber: "",
  manufactureDate: "",
  expiryDate: "",
};

const categories = [
  "General",
  "Tablet",
  "Capsule",
  "Syrup",
  "Injection",
  "Ointment",
  "Drops",
  "Other",
];

export default function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState("");

  const chooseImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 600 * 1024
    ) {
      setImageError("Choose a JPG, PNG or WebP photo smaller than 600 KB.");
      return;
    }
    setImageLoading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setForm((previous) => ({ ...previous, image: reader.result }));
      setImageLoading(false);
    };
    reader.onerror = () => {
      setImageError("This photo could not be read. Please choose it again.");
      setImageLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const loadMedicines = async () => {
    try {
      const { data } = await api.get("/medicines");
      setMedicines(data);
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  useEffect(() => {
    loadMedicines();
  }, []);

  const handleChange = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    const payload = {
      ...form,
      price: Number(form.price),
      quantity: Number(form.quantity),
      manufactureDate: form.manufactureDate || undefined,
    };

    try {
      if (editingId) {
        await api.put(`/medicines/${editingId}`, payload);
        setSuccess("Medicine updated");
      } else {
        await api.post("/medicines", payload);
        setSuccess("Medicine added");
      }
      if (daysUntil(payload.expiryDate) < 0) {
        setSuccess("Medicine saved, but hidden from customers because its expiry date has passed. Check the date against the packaging.");
      } else if (payload.quantity === 0) {
        setSuccess("Medicine saved, but hidden from customers because its stock quantity is zero.");
      }
      setForm(emptyForm);
      setEditingId(null);
      loadMedicines();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (medicine) => {
    setEditingId(medicine._id);
    setForm({
      name: medicine.name,
      company: medicine.company,
      category: medicine.category,
      description: medicine.description,
      image: medicine.image || "",
      price: medicine.price,
      quantity: medicine.quantity,
      batchNumber: medicine.batchNumber,
      manufactureDate: toInputDate(medicine.manufactureDate),
      expiryDate: toInputDate(medicine.expiryDate),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this medicine?")) {
      return;
    }
    try {
      await api.delete(`/medicines/${id}`);
      loadMedicines();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  const filteredMedicines = medicines.filter((medicine) =>
    medicine.name.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h2>Manage medicines</h2>
        <p className="muted">Add new medicines and manage your stock. Customers only see medicines with stock remaining and an expiry date of today or later.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit medicine" : "Add a medicine"}</h3>
        <p className="muted small">Fields marked * are required. Enter the expiry date printed on the packaging.</p>
        <div className="form-grid">
          <div>
            <label>Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label>Company</label>
            <input
              name="company"
              value={form.company}
              onChange={handleChange}
            />
          </div>
          <div>
            <label>Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Price (Rs.) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              name="price"
              value={form.price}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label>Quantity *</label>
            <input
              type="number"
              min="0"
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label>Batch Number</label>
            <input
              name="batchNumber"
              value={form.batchNumber}
              onChange={handleChange}
            />
          </div>
          <div>
            <label>Manufacture Date</label>
            <input
              type="date"
              name="manufactureDate"
              value={form.manufactureDate}
              onChange={handleChange}
            />
          </div>
          <div>
            <label>Expiry Date *</label>
            <input
              type="date"
              name="expiryDate"
              value={form.expiryDate}
              onChange={handleChange}
              required
            />
          </div>
          <div className="span-full">
            <label htmlFor="medicine-image">Medicine photo</label>
            <input
              id="medicine-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={chooseImage}
              disabled={imageLoading || loading}
              aria-describedby="medicine-image-help"
            />
            <p id="medicine-image-help" className="small muted">
              Upload the actual medicine or packaging. JPG, PNG or WebP, up to
              600 KB.
            </p>
            {imageError && (
              <p role="alert" className="danger-text">
                {imageError}
              </p>
            )}
            {imageLoading && <p role="status">Reading photo...</p>}
            {form.image && (
              <div className="medicine-image-preview">
                <MedicineImage
                  image={form.image}
                  name={form.name || "Medicine preview"}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={imageLoading || loading}
                  onClick={() =>
                    setForm((previous) => ({ ...previous, image: "" }))
                  }
                >
                  Remove photo
                </button>
              </div>
            )}
          </div>
          <div className="span-full">
            <label>Description</label>
            <textarea
              name="description"
              rows="2"
              value={form.description}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="btn-row">
          <button
            className="btn btn-primary"
            disabled={loading || imageLoading}
          >
            {editingId ? "Update Medicine" : "Add Medicine"}
          </button>
          {editingId && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={cancelEdit}
              disabled={imageLoading || loading}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="table-header">
          <h3>My Stock ({medicines.length})</h3>
          <input
            className="filter-input"
            placeholder="Filter by name..."
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        {filteredMedicines.length === 0 ? (
          <p className="muted">No medicines.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>In stock</th>
                  <th>Expiry</th>
                  <th>Customer visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMedicines.map((medicine) => {
                  const days = daysUntil(medicine.expiryDate);
                  return (
                    <tr key={medicine._id}>
                      <td>
                        <MedicineImage
                          image={medicine.image}
                          name={medicine.name}
                          small
                        />
                        <strong>{medicine.name}</strong>
                        <div className="small muted">{medicine.company}</div>
                      </td>
                      <td>{medicine.category}</td>
                      <td>{formatPrice(medicine.price)}</td>
                      <td className={medicine.quantity < 10 ? "warn-text" : ""}>
                        {medicine.quantity}
                      </td>
                      <td
                        className={
                          days < 0
                            ? "danger-text"
                            : days <= 30
                              ? "warn-text"
                              : ""
                        }
                      >
                        {formatDate(medicine.expiryDate)}
                        {days < 0 && <div className="small">Expired</div>}
                      </td>
                      <td>
                        {days < 0
                          ? "Hidden: expired"
                          : medicine.quantity === 0
                            ? "Hidden: out of stock"
                            : "Visible"}
                      </td>
                      <td className="actions">
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => startEdit(medicine)}
                          disabled={imageLoading || loading}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(medicine._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
