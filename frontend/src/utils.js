// Small helper functions shared by pages

export const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

export const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

export const formatPrice = (amount) => `Rs. ${Number(amount || 0).toFixed(2)}`;

// Number of whole days from today until the given date (negative = already passed)
export const daysUntil = (date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  return Math.round((targetDate - today) / (1000 * 60 * 60 * 24));
};

// For <input type="date"> values
export const toInputDate = (date) =>
  date ? new Date(date).toISOString().slice(0, 10) : "";
