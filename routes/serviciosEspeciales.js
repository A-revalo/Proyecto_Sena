import express from 'express';

const router = express.Router();

// Almacena los servicios especiales
const serviciosEspeciales = new Map();

// Solicitar un servicio especial
router.post('/solicitud', (req, res) => {
    const { userId, tipo, fecha, ubicacion } = req.body;
    
    const servicioId = Date.now().toString();
    const servicio = {
        id: servicioId,
        userId,
        tipo,
        fecha,
        ubicacion,
        estado: 'pendiente',
        createdAt: Date.now()
    };
    
    serviciosEspeciales.set(servicioId, servicio);
    
    // Notificar al cliente que su solicitud fue recibida
    global.io.to(userId).emit('servicioEspecialCreado', servicio);
    
    res.json({ success: true, servicioId });
});

// Actualizar estado de un servicio especial
router.put('/estado/:servicioId', (req, res) => {
    const { servicioId } = req.params;
    const { estado } = req.body;
    
    const servicio = serviciosEspeciales.get(servicioId);
    if (!servicio) {
        return res.status(404).json({ error: 'Servicio no encontrado' });
    }
    
    servicio.estado = estado;
    servicio.updatedAt = Date.now();
    serviciosEspeciales.set(servicioId, servicio);
    
    // Notificar al cliente del cambio de estado
    global.io.to(servicio.userId).emit('servicioEspecialActualizado', servicio);
    
    res.json({ success: true });
});

// Obtener servicios especiales de un usuario
router.get('/usuario/:userId', (req, res) => {
    const { userId } = req.params;
    
    const serviciosUsuario = Array.from(serviciosEspeciales.values())
        .filter(servicio => servicio.userId === userId);
    
    res.json(serviciosUsuario);
});

export default router;
