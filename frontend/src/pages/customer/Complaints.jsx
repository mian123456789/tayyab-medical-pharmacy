import { useEffect, useState } from "react";
import api, { getError } from "../../api";
import { formatDate, formatDateTime } from "../../utils";

const complaintTypes = [
  "General complaint",
  "Late delivery",
  "Wrong or damaged medicine",
  "Payment issue",
];

// The dropdown value is either "type:<complaint type>" or "order:<order id>"
const emptyForm = { subject: "", message: "", related: "type:General complaint" };

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const loadComplaints = async () => {
    try {
      const [complaint, order] = await Promise.all([
        api.get("/complaints/my"),
        api.get("/orders/my"),
      ]);
      setComplaints(complaint.data);
      setOrders(order.data);
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleChange = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    const [kind, value] = form.related.split(/:(.*)/);
    try {
      await api.post("/complaints", {
        subject: form.subject,
        message: form.message,
        category: kind === "type" ? value : undefined,
        orderId: kind === "order" ? value : undefined,
      });
      setForm(emptyForm);
      setSuccess("Complaint submitted. The retailer will answer soon.");
      loadComplaints();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Complaints</h2>
        <p className="muted">
          Have a problem? Send a complaint and see the retailer's answer here.
        </p>
      </div>

      <div className="two-col">
        <form className="card" onSubmit={handleSubmit}>
          <h3>New Complaint</h3>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <label>Related Order (optional)</label>
          <select name="related" value={form.related} onChange={handleChange}>
            <optgroup label="Complaint type">
              {complaintTypes.map((type) => (
                <option key={type} value={`type:${type}`}>
                  {type}
                </option>
              ))}
            </optgroup>
            {orders.length > 0 && (
              <optgroup label="About one of my orders">
                {orders.map((order) => (
                  <option key={order._id} value={`order:${order._id}`}>
                    #{order._id.slice(-6).toUpperCase()} ·{" "}
                    {order.retailer?.pharmacyName} · {formatDate(order.createdAt)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <label>Subject</label>
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            required
          />

          <label>Message</label>
          <textarea
            name="message"
            rows="5"
            value={form.message}
            onChange={handleChange}
            required
          />

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Submitting..." : "Submit Complaint"}
          </button>
        </form>

        <div>
          <h3>My Complaints</h3>
          {complaints.length === 0 ? (
            <div className="empty card">No complaints yet.</div>
          ) : (
            complaints.map((complaint) => (
              <div className="card complaint-card" key={complaint._id}>
                <div className="order-head">
                  <strong>{complaint.subject}</strong>
                  <span
                    className={`status status-${complaint.status.toLowerCase()}`}
                  >
                    {complaint.status}
                  </span>
                </div>
                <p className="small muted">
                  {complaint.category && `${complaint.category} · `}
                  {formatDateTime(complaint.createdAt)}
                  {complaint.retailer &&
                    ` · ${complaint.retailer.pharmacyName}`}
                </p>
                <p>{complaint.message}</p>
                {complaint.answer && (
                  <div className="answer-box">
                    <strong>
                      Answer from{" "}
                      {complaint.answeredBy?.pharmacyName || "Retailer"}:
                    </strong>
                    <p>{complaint.answer}</p>
                    <span className="small muted">
                      {formatDateTime(complaint.answeredAt)}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
