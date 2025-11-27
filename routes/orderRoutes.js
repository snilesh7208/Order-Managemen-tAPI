const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const auth = require("../middleware/auth");

function isAdmin(user) {
  return user.role === "admin";
}

// ------------------------
// 1️⃣ CREATE ORDER
// ------------------------
router.post("/", auth, async (req, res) => {
  try {
    const { items, totalAmount, shippingAddress, paymentStatus } = req.body;

    const order = await Order.create({
      user: req.user.id,
      items,
      totalAmount,
      shippingAddress,
      paymentStatus
    });

    res.status(201).json(order);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ------------------------
// 2️⃣ UPDATE STATUS (ADMIN)
// ------------------------
router.patch("/:id/status", auth, async (req, res) => {
  try {
    if (!isAdmin(req.user))
      return res.status(403).json({ message: "Admin only" });

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ------------------------
// 3️⃣ CANCEL ORDER
// ------------------------
router.delete("/:id", auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.user.toString() !== req.user.id && !isAdmin(req.user))
      return res.status(403).json({ message: "Not allowed" });

    order.status = "cancelled";
    await order.save();

    res.json({ message: "Cancelled", order });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ------------------------
// 4️⃣ DOWNLOAD INVOICE
// ------------------------
router.get("/:id/invoice", auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    const text = `
INVOICE
------------------------
Order ID: ${order._id}
Customer: ${order.user.name}
Email: ${order.user.email}
------------------------
Items:
${order.items.map(i => `${i.name} x ${i.quantity} = ${i.price * i.quantity}`).join("\n")}

Total Amount: ${order.totalAmount}
Status: ${order.status}
Payment: ${order.paymentStatus}
`;

    res.setHeader("Content-Disposition", `attachment; filename=invoice-${order._id}.txt`);
    res.send(text);

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
