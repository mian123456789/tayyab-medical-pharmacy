import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getError } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { formatDateTime, formatPrice } from "../../utils";

export default function Dashboard() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [medicinesResponse, orders, expiry, complaints] =
          await Promise.all([
            api.get("/medicines"),
            api.get("/orders/retailer"),
            api.get("/medicines/expiry", { params: { days: 30 } }),
            api.get("/complaints"),
          ]);
        setDashboardData({
          medicines: medicinesResponse.data,
          orders: orders.data,
          expiry: expiry.data,
          complaints: complaints.data,
        });
      } catch (requestError) {
        setError(getError(requestError));
      }
    };
    loadDashboard();
  }, []);

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }
  if (!dashboardData) {
    return <p className="muted">Loading...</p>;
  }

  const pendingOrders = dashboardData.orders.filter(
    (order) => order.status === "Pending"
  );
  const openComplaints = dashboardData.complaints.filter(
    (complaint) => complaint.status === "Open"
  );
  const lowStock = dashboardData.medicines.filter(
    (medicine) => medicine.quantity < 10
  );
  const revenue = dashboardData.orders
    .filter((order) => order.status === "Delivered")
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const stats = [
    {
      label: "Total Medicines",
      value: dashboardData.medicines.length,
      link: "/retailer/medicines",
    },
    {
      label: "Pending Orders",
      value: pendingOrders.length,
      link: "/retailer/orders",
    },
    {
      label: "Expired",
      value: dashboardData.expiry.expired.length,
      link: "/retailer/expiry",
      danger: true,
    },
    {
      label: "Expiring in 30 days",
      value: dashboardData.expiry.expiringSoon.length,
      link: "/retailer/expiry",
      warn: true,
    },
    {
      label: "Open Complaints",
      value: openComplaints.length,
      link: "/retailer/complaints",
    },
    {
      label: "Sales from delivered orders",
      value: formatPrice(revenue),
      link: "/retailer/orders",
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Welcome, {user.name}</h2>
        <p className="muted">{user.pharmacyName} — Retailer Dashboard</p>
      </div>

      <div className="card">
        <h3>What would you like to do?</h3>
        <p className="muted">Add medicines first, then manage customer orders as they arrive.</p>
        <div className="btn-row">
          <Link className="btn btn-primary" to="/retailer/medicines">Add or edit medicines</Link>
          <Link className="btn btn-outline" to="/retailer/orders">View customer orders</Link>
          <Link className="btn btn-outline" to="/retailer/expiry">Check expiry dates</Link>
        </div>
      </div>

      <div className="stats">
        {stats.map((stat) => (
          <Link
            to={stat.link}
            key={stat.label}
            className={`card stat ${stat.danger ? "stat-danger" : ""} ${stat.warn ? "stat-warn" : ""}`}
          >
            <span className="muted small">{stat.label}</span>
            <strong>{stat.value}</strong>
          </Link>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Recent Orders</h3>
          {dashboardData.orders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <table className="table">
              <tbody>
                {dashboardData.orders.slice(0, 5).map((order) => (
                  <tr key={order._id}>
                    <td>
                      #{order._id.slice(-6).toUpperCase()}
                      <div className="small muted">{order.customer?.name}</div>
                    </td>
                    <td className="small">{formatDateTime(order.createdAt)}</td>
                    <td>{formatPrice(order.totalAmount)}</td>
                    <td>
                      <span
                        className={`status status-${order.status.toLowerCase()}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3>Low Stock (less than 10)</h3>
          {lowStock.length === 0 ? (
            <p className="muted">All medicines are well stocked.</p>
          ) : (
            <ul className="item-list">
              {lowStock.map((medicine) => (
                <li key={medicine._id}>
                  {medicine.name}
                  <span
                    className={
                      medicine.quantity === 0 ? "danger-text" : "warn-text"
                    }
                  >
                    {medicine.quantity} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
