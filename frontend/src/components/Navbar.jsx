import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const icons = {
  "box-arrow-in-right": "→", "person-plus": "+", grid: "▦",
  receipt: "≡", "box-seam": "□", "calendar2-week": "▦",
  "chat-square-text": "…", search: "⌕", cart3: "▱",
  "x-lg": "×", list: "☰", capsule: "+",
  "chevron-right": "›", "chevron-left": "‹", "box-arrow-right": "→",
};
function Icon({ name }) {
  return (
    <span
      className="sidebar-icon"
      aria-hidden="true"
    >
      {icons[name]}
    </span>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigationGroups = !user
    ? [
        {
          title: "Get started",
          links: [
            { to: "/login", label: "Sign in", icon: "box-arrow-in-right" },
            { to: "/register", label: "Create account", icon: "person-plus" },
          ],
        },
      ]
    : user.role === "retailer"
      ? [
          {
            title: "Overview",
            links: [
              { to: "/retailer", label: "Dashboard", icon: "grid", end: true },
              { to: "/retailer/orders", label: "Orders", icon: "receipt" },
            ],
          },
          {
            title: "Stock",
            links: [
              {
                to: "/retailer/medicines",
                label: "Manage medicines",
                icon: "box-seam",
              },
              {
                to: "/retailer/expiry",
                label: "Check expiry dates",
                icon: "calendar2-week",
              },
            ],
          },
          {
            title: "Support",
            links: [
              {
                to: "/retailer/complaints",
                label: "Complaints",
                icon: "chat-square-text",
              },
            ],
          },
        ]
      : [
          {
            title: "Shop",
            links: [
              {
                to: "/customer",
                label: "Find medicines",
                icon: "search",
                end: true,
              },
              {
                to: "/customer/cart",
                label: "My cart",
                icon: "cart3",
                count: cart.length,
              },
              { to: "/customer/orders", label: "My orders", icon: "receipt" },
            ],
          },
          {
            title: "Support",
            links: [
              {
                to: "/customer/complaints",
                label: "Complaints",
                icon: "chat-square-text",
              },
            ],
          },
        ];

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate("/login");
  }

  return (
    <>
      <header className="mobile-nav">
        <Link to="/" className="mobile-brand">
          Tayyab Medical Pharmacy
        </Link>
        <button
          className="btn sidebar-control"
          aria-expanded={mobileOpen}
          aria-controls="pharmacy-sidebar"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          <Icon name={mobileOpen ? "x-lg" : "list"} />
        </button>
      </header>
      <aside
        id="pharmacy-sidebar"
        className={`pharmacy-sidebar ${mobileOpen ? "mobile-open" : ""}`}
        aria-label="Pharmacy navigation"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setMobileOpen(false);
          }
        }}
      >
        <Link
          to="/"
          className="sidebar-brand"
          onClick={() => setMobileOpen(false)}
          aria-label="Pharmacy home"
        >
          <img className="pharmacy-brand-logo" src="/tayyab-logo.png" alt="" />
          <span className="sidebar-brand-text sidebar-label">
            <strong>Tayyab</strong>
            <small>Medical Pharmacy</small>
          </span>
        </Link>
        <nav className="sidebar-menu" aria-label="Main navigation">
          {navigationGroups.map((group) => (
            <section
              key={group.title}
              className="sidebar-group"
              aria-label={group.title}
            >
              <h2 className="sidebar-section sidebar-label">{group.title}</h2>
              <ul className="sidebar-list">
                {group.links.map((link) => (
                  <li className="nav-item" key={link.to}>
                    <NavLink
                      to={link.to}
                      end={link.end}
                      className="sidebar-link"
                      title={link.label}
                      aria-label={
                        link.count
                          ? `${link.label}, ${link.count} items`
                          : link.label
                      }
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon name={link.icon} />
                      <span className="sidebar-label">{link.label}</span>
                      {link.count > 0 && (
                        <span className="sidebar-count badge">
                          {link.count}
                        </span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <footer className="sidebar-footer">
          {user && (
            <div className="sidebar-account sidebar-label">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          )}
          {user && (
            <button
              className="sidebar-link btn"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
            >
              <Icon name="box-arrow-right" />
              <span className="sidebar-label">Log out</span>
            </button>
          )}
        </footer>
      </aside>
    </>
  );
}
