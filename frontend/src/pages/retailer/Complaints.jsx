import { useEffect, useState } from "react";
import api, { getError } from "../../api";
import { formatDateTime } from "../../utils";

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState("");

  const loadComplaints = async () => {
    try {
      const { data } = await api.get("/complaints", {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setComplaints(data);
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [statusFilter]);

  const submitAnswer = async (id) => {
    setError("");
    try {
      await api.put(`/complaints/${id}/answer`, { answer: answers[id] || "" });
      setAnswers({ ...answers, [id]: "" });
      loadComplaints();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Complaint Answers</h2>
        <p className="muted">Read customer complaints and reply to them.</p>
      </div>

      <div className="filter-tabs">
        {[
          ["", "All"],
          ["Open", "Open"],
          ["Answered", "Answered"],
        ].map(([statusValue, label]) => (
          <button
            key={statusValue}
            className={statusFilter === statusValue ? "active" : ""}
            onClick={() => setStatusFilter(statusValue)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {complaints.length === 0 ? (
        <div className="empty card">No complaints.</div>
      ) : (
        complaints.map((complaint) => (
          <div className="card complaint-card" key={complaint._id}>
            <div className="order-head">
              <div>
                <strong>{complaint.subject}</strong>
                <div className="small muted">
                  {complaint.customer?.name} ({complaint.customer?.email}) ·{" "}
                  {formatDateTime(complaint.createdAt)}
                </div>
                <div className="small muted">
                  {complaint.order
                    ? `Order issue · order #${complaint.order._id.slice(-6).toUpperCase()}`
                    : complaint.category || "General complaint"}
                </div>
              </div>
              <span
                className={`status status-${complaint.status.toLowerCase()}`}
              >
                {complaint.status}
              </span>
            </div>

            <p>{complaint.message}</p>

            {complaint.status === "Answered" ? (
              <div className="answer-box">
                <strong>Your answer:</strong>
                <p>{complaint.answer}</p>
                <span className="small muted">
                  {formatDateTime(complaint.answeredAt)}
                </span>
              </div>
            ) : (
              <div className="answer-form">
                <textarea
                  rows="3"
                  placeholder="Write your answer..."
                  value={answers[complaint._id] || ""}
                  onChange={(event) =>
                    setAnswers({
                      ...answers,
                      [complaint._id]: event.target.value,
                    })
                  }
                />
                <button
                  className="btn btn-primary"
                  onClick={() => submitAnswer(complaint._id)}
                  disabled={!answers[complaint._id]?.trim()}
                >
                  Send Answer
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
