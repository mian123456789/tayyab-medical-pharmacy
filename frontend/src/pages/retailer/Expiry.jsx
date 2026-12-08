import { useEffect, useState } from "react";
import api, { getError } from "../../api";
import { daysUntil, formatDate, formatPrice } from "../../utils";

export default function Expiry() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState({ expired: [], expiringSoon: [] });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadExpiryReport = async () => {
    try {
      const { data } = await api.get("/medicines/expiry", { params: { days } });
      setReport(data);
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  useEffect(() => {
    loadExpiryReport();
  }, [days]);

  const removeMedicine = async (id) => {
    if (!window.confirm("Remove this medicine from stock?")) {
      return;
    }
    try {
      await api.delete(`/medicines/${id}`);
      loadExpiryReport();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  const removeAllExpired = async () => {
    if (!window.confirm("Remove ALL expired medicines from stock?")) {
      return;
    }
    setError("");
    try {
      const { data } = await api.delete("/medicines/expired/remove");
      setSuccess(data.message);
      loadExpiryReport();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  const renderMedicineTable = (medicines, isExpired) => (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Batch</th>
            <th>Qty</th>
            <th>Value</th>
            <th>Expiry Date</th>
            <th>{isExpired ? "Expired" : "Expires in"}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {medicines.map((medicine) => {
            const daysRemaining = daysUntil(medicine.expiryDate);
            return (
              <tr key={medicine._id}>
                <td>
                  <strong>{medicine.name}</strong>
                </td>
                <td>{medicine.batchNumber || "-"}</td>
                <td>{medicine.quantity}</td>
                <td>{formatPrice(medicine.price * medicine.quantity)}</td>
                <td>{formatDate(medicine.expiryDate)}</td>
                <td className={isExpired ? "danger-text" : "warn-text"}>
                  {isExpired
                    ? `${Math.abs(daysRemaining)} day(s) ago`
                    : daysRemaining === 0
                      ? "Today"
                      : `${daysRemaining} day(s)`}
                </td>
                <td>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => removeMedicine(medicine._id)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h2>Check expiry dates</h2>
        <p className="muted">
          Expired medicines are hidden from customers automatically. Remove them
          from stock here.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-header">
          <h3 className="danger-text">Expired ({report.expired.length})</h3>
          {report.expired.length > 0 && (
            <button className="btn btn-danger" onClick={removeAllExpired}>
              Remove All Expired
            </button>
          )}
        </div>
        {report.expired.length === 0 ? (
          <p className="muted">No expired medicines. 👍</p>
        ) : (
          renderMedicineTable(report.expired, true)
        )}
      </div>

      <div className="card">
        <div className="table-header">
          <h3 className="warn-text">
            Expiring Soon ({report.expiringSoon.length})
          </h3>
          <div className="order-actions">
            <label className="small">Within</label>
            <select
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
            </select>
          </div>
        </div>
        {report.expiringSoon.length === 0 ? (
          <p className="muted">Nothing expires within {days} days.</p>
        ) : (
          renderMedicineTable(report.expiringSoon, false)
        )}
      </div>
    </div>
  );
}
