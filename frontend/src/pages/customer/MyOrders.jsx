import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import api, { getError } from "../../api";
import { formatDateTime, formatPrice } from "../../utils";

export default function MyOrders() {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    try {
      const { data } = await api.get("/orders/my");
      setOrders(data);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const cancelOrder = async (id) => {
    if (!window.confirm("Cancel this order?")) {
      return;
    }
    try {
      await api.put(`/orders/${id}/cancel`);
      loadOrders();
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>My Orders</h2>
        <p className="muted">Track the status of your orders.</p>
      </div>

      {location.state?.placed && (
        <div className="alert alert-success">
          Your order has been placed successfully!
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading...</p>
      ) : orders.length === 0 ? (
        <div className="empty card">You have not placed any orders yet.</div>
      ) : (
        orders.map((order) => (
          <div className="card order-card" key={order._id}>
            <div className="order-head">
              <div>
                <strong>Order #{order._id.slice(-6).toUpperCase()}</strong>
                <div className="small muted">
                  {formatDateTime(order.createdAt)} ·{" "}
                  {order.retailer?.pharmacyName || order.retailer?.name}
                </div>
              </div>
              <span className={`status status-${order.status.toLowerCase()}`}>
                {order.status}
              </span>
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
              <span className="small muted">
                Deliver to: {order.shippingAddress}
              </span>
              <div className="order-actions">
                <strong>Total: {formatPrice(order.totalAmount)}</strong>
                {order.status === "Pending" && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => cancelOrder(order._id)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
