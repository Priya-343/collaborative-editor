const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:3000" }
});

// MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/collabDB")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

const Document = mongoose.model("Document", new mongoose.Schema({
  _id: String,
  data: Object
}));

// Create new doc
app.get("/new", async (req, res) => {
  const doc = await Document.create({
    _id: Date.now().toString(),
    data: ""
  });
  res.send(doc._id);
});

// SOCKET LOGIC (IMPORTANT)
io.on("connection", socket => {

  socket.on("get-document", async documentId => {
    let document = await Document.findById(documentId);

    if (!document) {
      document = await Document.create({
        _id: documentId,
        data: ""
      });
    }

    socket.join(documentId);
    socket.emit("load-document", document.data);

    socket.on("send-changes", delta => {
      socket.broadcast.to(documentId).emit("receive-changes", delta);
    });

    socket.on("save-document", async data => {
      await Document.findByIdAndUpdate(documentId, { data });
    });

  });

});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});