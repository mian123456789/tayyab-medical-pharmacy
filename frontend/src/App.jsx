import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";

import SearchMedicine from "./pages/customer/SearchMedicine";
import Cart from "./pages/customer/Cart";
import MyOrders from "./pages/customer/MyOrders";
import CustomerComplaints from "./pages/customer/Complaints";

import Dashboard from "./pages/retailer/Dashboard";
import Medicines from "./pages/retailer/Medicines";
import RetailerOrders from "./pages/retailer/Orders";
import Expiry from "./pages/retailer/Expiry";
import RetailerComplaints from "./pages/retailer/Complaints";

// Sends the user to the right home page for their role
function Home() {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Navigate
      to={user.role === "retailer" ? "/retailer" : "/customer"}
      replace
    />
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <div className="container">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Customer */}
            <Route element={<ProtectedRoute role="customer" />}>
              <Route path="/customer" element={<SearchMedicine />} />
              <Route path="/customer/cart" element={<Cart />} />
              <Route path="/customer/orders" element={<MyOrders />} />
              <Route
                path="/customer/complaints"
                element={<CustomerComplaints />}
              />
            </Route>

            {/* Retailer */}
            <Route element={<ProtectedRoute role="retailer" />}>
              <Route path="/retailer" element={<Dashboard />} />
              <Route path="/retailer/medicines" element={<Medicines />} />
              <Route path="/retailer/orders" element={<RetailerOrders />} />
              <Route path="/retailer/expiry" element={<Expiry />} />
              <Route
                path="/retailer/complaints"
                element={<RetailerComplaints />}
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
