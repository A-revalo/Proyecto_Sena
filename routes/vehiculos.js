import express from 'express';
import { getDistance } from 'geolib';

const router = express.Router();

// Almacena las ubicaciones de los camiones en memoria
const vehiculosLocations = new Map();
// Almacena las rutas programadas
const rutasProgramadas = new Map();

// Actualizar ubicación del vehículo
router.post('/ubicacion/:vehiculoId', (req, res) => {
    const { vehiculoId } = req.params;
    const { lat, lng } = req.body;
    
    vehiculosLocations.set(vehiculoId, { lat, lng, timestamp: Date.now() });
    
    // Notificar a los clientes cercanos
    notificarClientesCercanos(vehiculoId, lat, lng);
    
    res.json({ success: true });
});

// Obtener ubicación actual de un vehículo
router.get('/ubicacion/:vehiculoId', (req, res) => {
    const { vehiculoId } = req.params;
    const ubicacion = vehiculosLocations.get(vehiculoId);
    
    if (!ubicacion) {
        return res.status(404).json({ error: 'Vehículo no encontrado' });
    }
    
    res.json(ubicacion);
});

// Registrar una nueva ruta programada
router.post('/ruta', (req, res) => {
    const { vehiculoId, ruta, horario } = req.body;
    
    rutasProgramadas.set(vehiculoId, {
        ruta,
        horario,
        ultimaActualizacion: Date.now()
    });
    
    res.json({ success: true });
});

// Función para notificar a los clientes cercanos
const notificarClientesCercanos = (vehiculoId, lat, lng) => {
    // Esta función será llamada por Socket.IO
    global.io.emit('actualizacionUbicacion', {
        vehiculoId,
        lat,
        lng,
        timestamp: Date.now()
    });
};

export default router;
