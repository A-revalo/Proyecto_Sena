import express from "express";
import mysql from "mysql2";
import cors from "cors";
import { Server } from "socket.io";
import { createServer } from "http";
import { getDistance } from "geolib";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Ruta raíz
app.get("/", (req, res) => {
  res.json({ message: "Servidor Zero Waste funcionando correctamente" });
});

// 🔹 Conexión a MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "zero_waste"
});

db.connect(err => {
  if (err) {
    console.error("❌ Error de conexión a MySQL:", err);
    return;
  }
  console.log("✅ Conectado a la base de datos MySQL (zero_waste)");
});

// Configuración Socket.IO
io.on("connection", (socket) => {
  console.log("Cliente conectado (socket):", socket.id);

  socket.on("registrarUsuario", (userId) => {
    socket.join(userId);
    console.log(`Usuario ${userId} registrado para notificaciones`);
  });

  socket.on("disconnect", () => {
    console.log("Cliente desconectado:", socket.id);
  });
});

global.io = io;


// ============================
// 📌 VEHÍCULOS
// ============================
// 🔹 Traer vehículos con el nombre del conductor asignado
app.get("/vehiculos", (req, res) => {
  const sql = `
    SELECT v.id_Vehiculo, v.placa, v.modelo, v.capacidad, v.tipo,
           c.id_Conductor, CONCAT(c.nombre, ' ', c.apellido) AS conductor
    FROM vehiculo v
    LEFT JOIN conductor c ON v.id_Conductor = c.id_Conductor
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// Crear vehículo
app.post("/vehiculos", (req, res) => {
  const { placa, modelo, capacidad, tipo, id_Conductor } = req.body;
  db.query(
    "INSERT INTO vehiculo (placa, modelo, capacidad, tipo, id_Conductor) VALUES (?, ?, ?, ?, ?)",
    [placa, modelo, capacidad, tipo, id_Conductor || null],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Vehículo agregado", id: result.insertId });
    }
  );
});

// 🔹 Asignar conductor a un vehículo
app.put("/vehiculos/:id/asignar", (req, res) => {
  const { id } = req.params;
  const { id_Conductor } = req.body;
  db.query(
    "UPDATE vehiculo SET id_Conductor=? WHERE id_Vehiculo=?",
    [id_Conductor, id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Conductor asignado al vehículo" });
    }
  );
});

// Actualizar vehículo
app.put("/vehiculos/:id", (req, res) => {
  const { id } = req.params;
  const { placa, modelo, capacidad, tipo, id_Conductor } = req.body;
  db.query(
    "UPDATE vehiculo SET placa=?, modelo=?, capacidad=?, tipo=?, id_Conductor=? WHERE id_Vehiculo=?",
    [placa, modelo, capacidad, tipo, id_Conductor, id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Vehículo actualizado" });
    }
  );
});

app.delete("/vehiculos/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM vehiculo WHERE id_Vehiculo=?", [id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Vehículo eliminado" });
  });
});


// ============================
// 📌 RUTAS
// ============================

// 🔹 Asignar un vehículo a una ruta
app.post("/rutas/asignar", (req, res) => {
  const { id_Vehiculo, id_Ruta } = req.body;

  if (!id_Vehiculo || !id_Ruta) {
    return res.status(400).json({ error: "Faltan parámetros" });
  }

  // Actualizar ruta con el vehículo
  db.query(
    "UPDATE ruta SET id_Vehiculo=? WHERE id_Ruta=?",
    [id_Vehiculo, id_Ruta],
    (err) => {
      if (err) return res.status(500).json(err);

      // Actualizar también el vehículo con la ruta
      db.query(
        "UPDATE vehiculo SET id_Ruta=? WHERE id_Vehiculo=?",
        [id_Ruta, id_Vehiculo],
        (err2) => {
          if (err2) return res.status(500).json(err2);
          res.json({ message: "✅ Vehículo asignado a la ruta correctamente" });
        }
      );
    }
  );
});

// 🔹 Actualizar ruta
app.put("/rutas/:id", (req, res) => {
  const { id } = req.params;
  const { nombre_ruta, punto_inicio, punto_fin, distancia, frecuencia, id_Vehiculo } = req.body;

  db.query(
    "UPDATE ruta SET nombre_ruta=?, punto_inicio=?, punto_fin=?, distancia=?, frecuencia=?, id_Vehiculo=? WHERE id_Ruta=?",
    [nombre_ruta, punto_inicio, punto_fin, distancia, frecuencia, id_Vehiculo || null, id],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Ruta actualizada correctamente" });
    }
  );
});

// Eliminar ruta
app.delete("/rutas/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM ruta WHERE id_Ruta=?", [id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Ruta eliminada" });
  });
});


// ============================
// 📌 CONDUCTORES
// ============================
app.get("/conductores", (req, res) => {
  db.query("SELECT id_Conductor, nombre, apellido FROM conductor", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post("/conductores", (req, res) => {
  const { nombre, apellido, telefono, direccion, licencia } = req.body;
  db.query(
    "INSERT INTO conductor (nombre, apellido, telefono, direccion, licencia, contraseña) VALUES (?, ?, ?, ?, ?, '')",
    [nombre, apellido, telefono, direccion, licencia],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Conductor agregado", id: result.insertId });
    }
  );
});


// ============================
// 📌 CIUDADANOS
// ============================
app.get("/ciudadanos", (req, res) => {
  db.query("SELECT * FROM ciudadanos", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post("/ciudadanos", (req, res) => {
  const { nombre, apellido, documento, telefono, direccion, localidad, barrio, email } = req.body;
  db.query(
    "INSERT INTO ciudadanos (nombre, apellido, documento, telefono, direccion, localidad, barrio, email, contraseña) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '')",
    [nombre, apellido, documento, telefono, direccion, localidad, barrio, email],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Ciudadano agregado", id: result.insertId });
    }
  );
});


// ============================
// 📌 Servidor
// ============================
const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
