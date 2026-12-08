import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getError } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { formatPrice } from "../../utils";

export default function Cart() {
  const { user } = useAuth();
  const { cart, updateQuantity, removeFromCart, clearCart, total } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState(user.address || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const placeOrder = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/orders", {
        items: cart.map((item) => ({
          medicineId: item._id,
          quantity: item.quantity,
        })),
        shippingAddress: address,
        phone,
      });
      clearCart();
      navigate("/customer/orders", { state: { placed: true } });
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h2>My cart</h2>
        </div>
        <div className="empty card">
          Your cart is empty. <Link to="/customer">Search medicines</Link> to
          add some.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h2>My cart</h2>
        <p className="muted">Review your cart and place the order.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="two-col">
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item._id}>
                  <td>
                    <strong>{item.name}</strong>
                    <div className="small muted">{item.pharmacy}</div>
                  </td>
                  <td>{formatPrice(item.price)}</td>
                  <td>
                    <input
                      className="qty-input"
                      type="number"
                      min="1"
                      max={item.stock}
                      value={item.quantity}
                      onChange={(event) =>
                        updateQuantity(item._id, Number(event.target.value))
                      }
                    />
                  </td>
                  <td>{formatPrice(item.price * item.quantity)}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => removeFromCart(item._id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="card" onSubmit={placeOrder}>
          <h3>Delivery Details</h3>
          <label>Delivery address</label>
          <textarea
            rows="3"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            required
          />
          <label>Phone</label>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />

          <div className="total-row">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </div>
          <p className="small muted">Payment: Cash on Delivery</p>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Placing order..." : "Place Order"}
          </button>
        </form>
      </div>
    </div>
  );
}
