export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <aside className="auth-intro">
        <img className="auth-brand-logo" src="/tayyab-logo.png" alt="Tayyab Medical Pharmacy" />
        <span className="eyebrow">Welcome to Tayyab Medical Pharmacy</span>
        <h1 className="auth-headline">Find and order<br /><span>medicines.</span></h1>
        <p>
          Find available medicines, keep track of your orders, and contact the
          pharmacy when you need a hand.
        </p>
        <div className="auth-note auth-retailer-card">
          <span className="brand-icon" aria-hidden="true">
            +
          </span>
          <div>
            <h3>Running a pharmacy?</h3>
            <p>
              Create a retailer account to add medicines, manage stock and handle customer orders.
            </p>
          </div>
        </div>
      </aside>
      <div className="auth-card card">{children}</div>
    </div>
  );
}
