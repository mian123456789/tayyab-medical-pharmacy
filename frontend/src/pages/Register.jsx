import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getError } from "../api";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
    phone: "",
    address: "",
    pharmacyName: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const errorRef = useRef(null);
  const emailAlreadyRegistered = error === "Email is already registered";

  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
      errorRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [error]);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleChange = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/");
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2>Create an account</h2>
      <p className="muted">
        Choose how you'll use the pharmacy, then add your details.
      </p>

      <form onSubmit={handleSubmit}>
        <label>Choose your account type</label>
        <div className="role-toggle">
          {["customer", "retailer"].map((role) => (
            <button
              type="button"
              key={role}
              aria-pressed={form.role === role}
              className={form.role === role ? "active" : ""}
              onClick={() => setForm({ ...form, role: role })}
            >
              {role === "customer" ? "Customer — buy medicines" : "Retailer — sell medicines"}
            </button>
          ))}
        </div>

        <label htmlFor="register-name">Full Name</label>
        <input
          id="register-name"
          autoComplete="name"
          name="name"
          value={form.name}
          onChange={handleChange}
          required
        />

        {form.role === "retailer" && (
          <>
            <label htmlFor="register-pharmacyName">Pharmacy Name</label>
            <input
              id="register-pharmacyName"
              autoComplete="organization"
              name="pharmacyName"
              value={form.pharmacyName}
              onChange={handleChange}
              required
            />
          </>
        )}

        <label htmlFor="register-email">Email</label>
        <input
          type="email"
          id="register-email"
          autoComplete="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <label htmlFor="register-password">Password (min 6 characters)</label>
        <input
          type="password"
          id="register-password"
          autoComplete="new-password"
          name="password"
          minLength={6}
          value={form.password}
          onChange={handleChange}
          required
        />

        <label htmlFor="register-phone">Phone (optional)</label>
        <input
          id="register-phone"
          autoComplete="tel"
          name="phone"
          value={form.phone}
          onChange={handleChange}
        />

        <label htmlFor="register-address">Address (optional)</label>
        <input
          id="register-address"
          autoComplete="street-address"
          name="address"
          value={form.address}
          onChange={handleChange}
        />

        {error && (
          <div
            ref={errorRef}
            className="alert alert-error registration-error"
            role="alert"
            tabIndex={-1}
          >
            {emailAlreadyRegistered ? (
              <>
                An account with this email already exists.{" "}
                <Link to="/login">Sign in</Link> or use a different email
                address.
              </>
            ) : (
              error
            )}
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading}
        >
          {loading ? "Creating your account..." : "Create account"}
        </button>
      </form>

      <p className="center">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
