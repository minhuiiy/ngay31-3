const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  messageContent: {
    type: { type: String }, // "text" hoặc "file"
    text: { type: String }  // Nội dung tin nhắn
  }
}, { timestamps: true });

module.exports = mongoose.model("message", messageSchema);
