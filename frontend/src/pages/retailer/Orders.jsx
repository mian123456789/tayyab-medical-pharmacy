import { useEffect, useState } from "react";
import api, { getError } from "../../api";
import { formatDateTime, formatPrice } from "../../utils";

const statuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    try {
      const { data } = await api.get("/orders/retailer", {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setOrders(data);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const changeStatus = async (id, status) => {
    if (
      status === "Cancelled" &&
      !window.confirm("Cancel this order? Stock will be restored.")
    ) {
      return;
    }
    setError("");
    try {
      await api.put(`/orders/${id}/status`, { status });
      loadOrders();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Orders</h2>
        <p className="muted">
          See orders from customers and update their status.
        </p>
      </div>

      <div className="filter-tabs">
        <button
          className={statusFilter === "" ? "active" : ""}
          onClick={() => setStatusFilter("")}
        >
          All
        </button>
        {statuses.map((status) => (
          <button
            key={status}
            className={statusFilter === status ? "active" : ""}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading...</p>
      ) : orders.length === 0 ? (
        <div className="empty card">No orders found.</div>
      ) : (
        orders.map((order) => {
          const isOrderFinal =
            order.status === "Delivered" || order.status === "Cancelled";
          return (
            <div className="card order-card" key={order._id}>
              <div className="order-head">
                <div>
                  <strong>Order #{order._id.slice(-6).toUpperCase()}</strong>
                  <div className="small muted">
                    {formatDateTime(order.createdAt)}
                  </div>
                </div>
                <span className={`status status-${order.status.toLowerCase()}`}>
                  {order.status}
                </span>
              </div>

              <div className="customer-info small">
                <div>
                  <strong>Customer:</strong> {order.customer?.name} (
                  {order.customer?.email})
                </div>
                <div>
                  <strong>Phone:</strong> {order.phone}
                </div>
                <div>
                  <strong>Address:</strong> {order.shippingAddress}
                </div>
              </div>

              <ul className="item-list">
                {order.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    {item.name} × {item.quantity}
                    <span>{formatPrice(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="order-foot">
                <strong>Total: {formatPrice(order.totalAmount)}</strong>
                {!isOrderFinal && (
                  <div className="order-actions">
                    <label className="small">Update status:</label>
                    <select
                      value={order.status}
                      onChange={(event) =>
                        changeStatus(order._id, event.target.value)
                      }
                    >
                      {statuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
