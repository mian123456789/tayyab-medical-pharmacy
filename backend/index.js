const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const connectDB = require("./connection");
const User = require("./models/User");
const Medicine = require("./models/Medicine");
const Order = require("./models/Order");
const Complaint = require("./models/Complaint");
const { protect, authorize } = require("./middleware/auth");
const normalizeOrderItems = require("./utils/orderItems");
const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.get("/", (req, res) => res.json({ message: "Pharmacy Management System API is running" }));

// ===== AUTH =====
const generateToken = (id) =>
  jwt.sign(
    {
      id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  pharmacyName: user.pharmacyName,
  token: generateToken(user._id),
});


app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address, pharmacyName } =
      req.body;
  
    if (![name, email, password, role].every(
      (value) => typeof value === "string" && value.trim()
    )) {
      return res.status(400).json({
        message: "Name, email, password and role are required",
      });
    }
    if (!["customer", "retailer"].includes(role)) {
      return res.status(400).json({
        message: "Role must be customer or retailer",
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }
    if (role === "retailer" &&
        (typeof pharmacyName !== "string" || !pharmacyName.trim())) {
      return res.status(400).json({
        message: "Pharmacy name is required for retailers",
      });
    }

    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
    });
    if (existingUser) {
      return res.status(400).json({
        message: "Email is already registered",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone,
      address,
      pharmacyName,
    });
    res.status(201).json(userResponse(user));
  
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
  
    if (typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }
  
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }
  
    res.json(userResponse(user));
  
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
app.get("/api/auth/me", protect, async (req, res, next) => {
  try {
    res.json(req.user);
  
  } catch (error) {
    next(error);
  }
});

// ===== MEDICINE =====
const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};
app.use("/api/medicines", protect);

// GET /api/medicines/search
app.get("/api/medicines/search", authorize("customer"), async (req, res, next) => {
  try {
    if (req.query.q !== undefined && typeof req.query.q !== "string") {
      return res.status(400).json({ message: "Search must be text" });
    }
    const searchTerm = (req.query.q || "").trim();
    const filter = {
      quantity: {
        $gt: 0,
      },
      expiryDate: {
        $gte: startOfToday(),
      },
    };
  
    if (searchTerm) {
      const searchPattern = new RegExp(
        searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        {
          name: searchPattern,
        },
        {
          company: searchPattern,
        },
        {
          category: searchPattern,
        },
      ];
    }
  
    const medicines = await Medicine.find(filter)
      .populate("retailer", "name pharmacyName")
      .sort({
        name: 1,
      });
  
    res.json(medicines);
  
  } catch (error) {
    next(error);
  }
});

// GET /api/medicines/expiry
app.get("/api/medicines/expiry", authorize("retailer"), async (req, res, next) => {
  try {
    const days =
      req.query.days === undefined ? 30 : Number(req.query.days);
    if (!Number.isSafeInteger(days) || days < 0 || days > 3650) {
      return res
        .status(400)
        .json({ message: "Days must be a whole number from 0 to 3650" });
    }
    const today = startOfToday();
    const expiryCutoff = new Date(today);
    expiryCutoff.setDate(expiryCutoff.getDate() + days);
  
    const expired = await Medicine.find({
      retailer: req.user._id,
      expiryDate: {
        $lt: today,
      },
    }).sort({
      expiryDate: 1,
    });
  
    const expiringSoon = await Medicine.find({
      retailer: req.user._id,
      expiryDate: {
        $gte: today,
        $lte: expiryCutoff,
      },
    }).sort({
      expiryDate: 1,
    });
  
    res.json({
      days,
      expired,
      expiringSoon,
    });
  
  } catch (error) {
    next(error);
  }
});

// DELETE /api/medicines/expired/remove
app.delete("/api/medicines/expired/remove", authorize("retailer"), async (req, res, next) => {
  try {
    const result = await Medicine.deleteMany({
      retailer: req.user._id,
      expiryDate: {
        $lt: startOfToday(),
      },
    });
    res.json({
      message: `${result.deletedCount} expired medicine(s) removed`,
    });
  
  } catch (error) {
    next(error);
  }
});

// GET /api/medicines
app.get("/api/medicines", authorize("retailer"), async (req, res, next) => {
  try {
    const medicines = await Medicine.find({
      retailer: req.user._id,
    }).sort({
      createdAt: -1,
    });
    res.json(medicines);
  
  } catch (error) {
    next(error);
  }
});

// POST /api/medicines
app.post("/api/medicines", authorize("retailer"), async (req, res, next) => {
  try {
    const { name, price, quantity, expiryDate } = req.body;
  
    if (!name || price === undefined || quantity === undefined || !expiryDate) {
      return res.status(400).json({
        message: "Name, price, quantity and expiry date are required",
      });
    }
  
    const medicine = await Medicine.create({
      ...req.body,
      retailer: req.user._id,
    });
    res.status(201).json(medicine);
  
  } catch (error) {
    next(error);
  }
});

// PUT /api/medicines/:id
app.put("/api/medicines/:id", authorize("retailer"), async (req, res, next) => {
  try {
    const medicine = await Medicine.findOne({
      _id: req.params.id,
      retailer: req.user._id,
    });
    if (!medicine) {
      return res.status(404).json({
        message: "Medicine not found",
      });
    }
  
    const editableFields = [
      "name",
      "company",
      "category",
      "description",
      "image",
      "price",
      "quantity",
      "batchNumber",
      "manufactureDate",
      "expiryDate",
    ];
    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        medicine[field] = req.body[field];
      }
    });
  
    await medicine.save();
    res.json(medicine);
  
  } catch (error) {
    next(error);
  }
});

// DELETE /api/medicines/:id
app.delete("/api/medicines/:id", authorize("retailer"), async (req, res, next) => {
  try {
    const medicine = await Medicine.findOneAndDelete({
      _id: req.params.id,
      retailer: req.user._id,
    });
    if (!medicine) {
      return res.status(404).json({
        message: "Medicine not found",
      });
    }
    res.json({
      message: "Medicine deleted",
    });
  
  } catch (error) {
    next(error);
  }
});

// ===== ORDER =====
async function restoreStock(order) {
  for (const item of order.items) {
    await Medicine.findByIdAndUpdate(item.medicine, {
      $inc: {
        quantity: item.quantity,
      },
    });
  }
}
app.use("/api/orders", protect);

// POST /api/orders
app.post("/api/orders", authorize("customer"), async (req, res, next) => {
  try {
    const { items, shippingAddress, phone } = req.body;
  
    const cartItems = normalizeOrderItems(items);
    if (typeof shippingAddress !== "string" || !shippingAddress.trim() ||
        typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({
        message: "Shipping address and phone are required",
      });
    }
  
    const today = new Date();
    today.setHours(0, 0, 0, 0);
  
    // Check every cart item before changing stock or creating orders.
    const validatedItems = [];
    for (const item of cartItems) {
      const requestedQuantity = item.quantity;
  
      const medicine = await Medicine.findById(item.medicineId);
      if (!medicine) {
        return res.status(404).json({
          message: "A medicine in your cart no longer exists",
        });
      }
      if (medicine.expiryDate < today) {
        return res.status(400).json({
          message: `${medicine.name} is expired`,
        });
      }
      if (medicine.quantity < requestedQuantity) {
        return res.status(400).json({
          message: `Only ${medicine.quantity} unit(s) of ${medicine.name} available`,
        });
      }
      validatedItems.push({
        medicine,
        qty: requestedQuantity,
      });
    }
  
    // Each pharmacy receives its own order when a cart spans several retailers.
    const itemsByRetailer = {};
    for (const { medicine, qty: requestedQuantity } of validatedItems) {
      const retailerKey = medicine.retailer.toString();
      if (!itemsByRetailer[retailerKey]) {
        itemsByRetailer[retailerKey] = [];
      }
      itemsByRetailer[retailerKey].push({
        medicine,
        qty: requestedQuantity,
      });
    }
  
    const orders = [];
    for (const retailerId of Object.keys(itemsByRetailer)) {
      const orderItems = itemsByRetailer[retailerId].map(
        ({ medicine, qty: requestedQuantity }) => ({
          medicine: medicine._id,
          name: medicine.name,
          price: medicine.price,
          quantity: requestedQuantity,
        })
      );
      const totalAmount = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
  
      for (const { medicine, qty: requestedQuantity } of itemsByRetailer[
        retailerId
      ]) {
        medicine.quantity -= requestedQuantity;
        await medicine.save();
      }
  
      const order = await Order.create({
        customer: req.user._id,
        retailer: retailerId,
        items: orderItems,
        totalAmount,
        shippingAddress: shippingAddress.trim(),
        phone: phone.trim(),
      });
      orders.push(order);
    }
  
    res.status(201).json({
      message: "Order placed successfully",
      orders,
    });
  
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/my
app.get("/api/orders/my", authorize("customer"), async (req, res, next) => {
  try {
    const orders = await Order.find({
      customer: req.user._id,
    })
      .populate("retailer", "name pharmacyName phone")
      .sort({
        createdAt: -1,
      });
    res.json(orders);
  
  } catch (error) {
    next(error);
  }
});

// PUT /api/orders/:id/cancel
app.put("/api/orders/:id/cancel", authorize("customer"), async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id,
    });
    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }
    if (order.status !== "Pending") {
      return res.status(400).json({
        message: "Only pending orders can be cancelled",
      });
    }
  
    await restoreStock(order);
    order.status = "Cancelled";
    await order.save();
    res.json(order);
  
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/retailer
app.get("/api/orders/retailer", authorize("retailer"), async (req, res, next) => {
  try {
    const filter = {
      retailer: req.user._id,
    };
    if (req.query.status) {
      filter.status = req.query.status;
    }
  
    const orders = await Order.find(filter)
      .populate("customer", "name email phone")
      .sort({
        createdAt: -1,
      });
    res.json(orders);
  
  } catch (error) {
    next(error);
  }
});

// PUT /api/orders/:id/status
app.put("/api/orders/:id/status", authorize("retailer"), async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid status",
      });
    }
  
    const order = await Order.findOne({
      _id: req.params.id,
      retailer: req.user._id,
    });
    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }
    if (order.status === "Cancelled" || order.status === "Delivered") {
      return res.status(400).json({
        message: `Order is already ${order.status}`,
      });
    }
  
    if (status === "Cancelled") {
      await restoreStock(order);
    }
  
    order.status = status;
    await order.save();
    res.json(order);
  
  } catch (error) {
    next(error);
  }
});

// ===== COMPLAINT =====

app.use("/api/complaints", protect);

// POST /api/complaints
app.post("/api/complaints", authorize("customer"), async (req, res, next) => {
  try {
    const { subject, message, orderId, category } = req.body;
  
    if (typeof subject !== "string" || !subject.trim() ||
        typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Subject and message are required",
      });
    }
  
    let retailer = null;
    let order = null;
    let complaintCategory = category || "General complaint";

    if (!orderId && !Complaint.COMPLAINT_TYPES.includes(complaintCategory)) {
      return res.status(400).json({
        message: "Invalid complaint type",
      });
    }

    if (orderId) {
      complaintCategory = "Order issue";
      const matchingOrder = await Order.findOne({
        _id: orderId,
        customer: req.user._id,
      });
      if (!matchingOrder) {
        return res.status(404).json({
          message: "Order not found",
        });
      }
      order = matchingOrder._id;
      retailer = matchingOrder.retailer;
    }
  
    const complaint = await Complaint.create({
      customer: req.user._id,
      order,
      retailer,
      category: complaintCategory,
      subject: subject.trim(),
      message: message.trim(),
    });
  
    res.status(201).json(complaint);
  
  } catch (error) {
    next(error);
  }
});

// GET /api/complaints/my
app.get("/api/complaints/my", authorize("customer"), async (req, res, next) => {
  try {
    const complaints = await Complaint.find({
      customer: req.user._id,
    })
      .populate("retailer", "name pharmacyName")
      .populate("answeredBy", "name pharmacyName")
      .sort({
        createdAt: -1,
      });
    res.json(complaints);
  
  } catch (error) {
    next(error);
  }
});

// GET /api/complaints
app.get("/api/complaints", authorize("retailer"), async (req, res, next) => {
  try {
    const filter = {
      $or: [
        {
          retailer: req.user._id,
        },
        {
          retailer: null,
        },
      ],
    };
    if (req.query.status) {
      filter.status = req.query.status;
    }
  
    const complaints = await Complaint.find(filter)
      .populate("customer", "name email phone")
      .populate("order", "totalAmount status createdAt")
      .sort({
        createdAt: -1,
      });
    res.json(complaints);
  
  } catch (error) {
    next(error);
  }
});

// PUT /api/complaints/:id/answer
app.put("/api/complaints/:id/answer", authorize("retailer"), async (req, res, next) => {
  try {
    const { answer } = req.body;
    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(400).json({
        message: "Answer is required",
      });
    }
  
    const complaint = await Complaint.findOne({
      _id: req.params.id,
      $or: [
        {
          retailer: req.user._id,
        },
        {
          retailer: null,
        },
      ],
    });
    if (!complaint) {
      return res.status(404).json({
        message: "Complaint not found",
      });
    }
  
    complaint.answer = answer.trim();
    complaint.answeredBy = req.user._id;
    complaint.answeredAt = new Date();
    complaint.status = "Answered";
    await complaint.save();
  
    res.json(complaint);
  
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use(require("./middleware/errorHandler"));

// Importing the app in tests does not start a server or connect to MongoDB.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  });
}
module.exports = app;
