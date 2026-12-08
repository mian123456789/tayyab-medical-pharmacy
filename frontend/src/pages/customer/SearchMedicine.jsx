import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getError } from "../../api";
import { useCart } from "../../context/CartContext";
import { formatDate, formatPrice } from "../../utils";
import MedicineImage from "../../components/MedicineImage";

export default function SearchMedicine() {
  const { cart, addToCart } = useCart();
  const [query, setQuery] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [quantities, setQuantities] = useState({});

  const search = async (searchTerm = query) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/medicines/search", {
        params: { q: searchTerm },
      });
      setMedicines(data);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  // Show all available medicines on first load
  useEffect(() => {
    search("");
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    search();
  };

  const handleAdd = (medicine) => {
    const requestedQuantity = Number(quantities[medicine._id]) || 1;
    addToCart(medicine, requestedQuantity);
    setMessage(`${medicine.name} added to cart`);
    setTimeout(() => setMessage(""), 2000);
  };

  const inCart = (id) => cart.find((item) => item._id === id)?.quantity || 0;

  return (
    <div>
      <div className="page-header">
        <span className="eyebrow">Browse the pharmacy</span>
        <h2>Find medicines</h2>
        <p className="muted">
          Search for a medicine, choose a quantity, then add it to your cart.
        </p>
      </div>

      <p className="muted small">Only medicines in stock and within their expiry date are shown. <Link to="/customer/cart">Go to my cart</Link> to place your order.</p>

      <form className="search-bar" onSubmit={handleSubmit}>
        <input
          aria-label="Search medicines by name, company or category"
          placeholder="Search by medicine name, company or category..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="btn btn-primary" disabled={loading}>Search</button>
        <button type="button" className="btn btn-outline" disabled={loading} onClick={() => { setQuery(""); search(""); }}>Show all</button>
      </form>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted" role="status">
          Checking available medicines...
        </p>
      ) : error ? null : medicines.length === 0 ? (
        <div className="empty card">
          <h3>
            {query.trim()
              ? "No medicines match your search"
              : "No medicines available yet"}
          </h3>
          <p>
            {query.trim()
              ? "Try another name, check the spelling, or search by company."
              : "No in-stock, unexpired medicines are available. Please check again later."}
          </p>
        </div>
      ) : (
        <div className="grid">
          {medicines.map((medicine) => (
            <div className="card medicine-card" key={medicine._id}>
              <MedicineImage image={medicine.image} name={medicine.name} />
              <div className="medicine-top">
                <h3>{medicine.name}</h3>
                <span className="tag">{medicine.category}</span>
              </div>
              {medicine.company && (
                <p className="muted small">by {medicine.company}</p>
              )}
              {medicine.description && (
                <p className="small">{medicine.description}</p>
              )}

              <div className="medicine-info">
                <div>
                  <span className="muted">Price</span>
                  <strong>{formatPrice(medicine.price)}</strong>
                </div>
                <div>
                  <span className="muted">In stock</span>
                  <strong>{medicine.quantity}</strong>
                </div>
                <div>
                  <span className="muted">Expiry</span>
                  <strong>{formatDate(medicine.expiryDate)}</strong>
                </div>
              </div>
              <p className="small muted">
                Pharmacy:{" "}
                {medicine.retailer?.pharmacyName || medicine.retailer?.name}
              </p>

              <div className="add-row">
                <input
                  aria-label={`Quantity of ${medicine.name}`}
                  type="number"
                  min="1"
                  max={medicine.quantity}
                  value={quantities[medicine._id] || 1}
                  onChange={(event) =>
                    setQuantities({
                      ...quantities,
                      [medicine._id]: event.target.value,
                    })
                  }
                />
                <button
                  className="btn btn-primary"
                  onClick={() => handleAdd(medicine)}
                  disabled={inCart(medicine._id) >= medicine.quantity}
                >
                  {inCart(medicine._id) >= medicine.quantity
                    ? "All available stock in cart"
                    : "Add to Cart"}
                </button>
              </div>
              {inCart(medicine._id) > 0 && (
                <p className="small success-text">
                  {inCart(medicine._id)} in cart
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
