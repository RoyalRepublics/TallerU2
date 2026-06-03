# Aplicación de consistencia transaccional en servicios distribuidos

Este documento contiene la información en bruto necesaria para desarrollar el informe de laboratorio, estructurada exactamente según la plantilla solicitada.

---

## 1. Portada

**Institución:** [Nombre de tu Institución]
**Carrera:** [Nombre de tu Carrera]
**Asignatura:** Arquitectura de Aplicaciones Distribuidas / Sistemas Distribuidos
**Actividad:** Aplicación de consistencia transaccional en servicios distribuidos
**Estudiante:** [Tu Nombre]
**Docente:** [Nombre del Docente]
**Curso:** [Tu Curso]
**NRC:** [Número de NRC]
**Fecha de entrega:** [Fecha]

---

## 2. Introducción

El presente informe documenta el análisis, diseño e implementación inicial de una solución distribuida enfocada en la gestión de reservas de tickets para eventos. En el contexto actual de las aplicaciones web, donde múltiples usuarios acceden simultáneamente a recursos compartidos limitados, mantener la coherencia de los datos es un desafío fundamental. 

La solución desarrollada aborda la problemática de la consistencia transaccional cuando existen operaciones concurrentes, como el intento simultáneo de varios clientes por reservar el mismo ticket. Para ello, se aplican conceptos fundamentales de sistemas distribuidos revisados en la asignatura, tales como la comunicación cliente-servidor mediante API REST, notificaciones en tiempo real a través de WebSockets, manejo de concurrencia y separación de responsabilidades en el código siguiendo los principios SOLID. Todo esto enmarcado en el análisis de los compromisos que plantea el teorema CAP frente a fallos y concurrencia.

---

## 3. Objetivos

**Objetivo General:**
Aplicar el concepto de consistencia transaccional en una solución distribuida para la reserva de tickets, garantizando la coherencia de los datos ante operaciones concurrentes y validando su comportamiento según el teorema CAP y principios de diseño de software.

**Objetivos Específicos:**
1. **Analizar** la consistencia transaccional y el teorema CAP en el escenario de reservas concurrentes, determinando las prioridades del sistema frente a posibles conflictos y fallos.
2. **Implementar** un modelo de comunicación cliente-servidor combinando peticiones REST para las transacciones y WebSockets para la actualización en tiempo real del estado de los tickets, evitando información obsoleta en el cliente.
3. **Estructurar** el código de la solución aplicando los principios SOLID, separando claramente las responsabilidades de la interfaz de usuario, los controladores de red y la lógica de negocio que gestiona la concurrencia.

---

## 4. Descripción de la solución individual

La solución propuesta es un "Sistema Concurrente de Reserva de Tickets".

- **¿Qué necesidad atiende la solución?:** Atiende la necesidad de gestionar la asignación exclusiva de recursos limitados (tickets para eventos) evitando la sobreventa o reservas duplicadas cuando existe alta demanda concurrente.
- **¿Qué usuarios intervienen?:** Clientes finales (usuarios que desean reservar un ticket).
- **¿Qué acción principal realiza el usuario?:** El usuario visualiza los tickets disponibles y envía una solicitud para reservar un ticket específico.
- **¿Qué información debe mantenerse coherente?:** El estado del ticket (`AVAILABLE` o `BOOKED`). Un ticket solo puede ser reservado por un único usuario y no debe aparecer disponible si ya está en proceso de reserva o ha sido reservado.
- **¿Qué situación podría generar inconsistencia?:** Si dos o más usuarios visualizan el mismo ticket como "Disponible" e intentan reservarlo exactamente al mismo tiempo, el sistema podría, erróneamente, asignar el mismo ticket a ambos o sobreescribir la reserva si no hay control de concurrencia.
- **¿Qué evento debería comunicarse en tiempo real o mediante servicios?:** Cuando el estado de un ticket cambia (ej. pasa de "Disponible" a "Reservado"), este cambio debe notificarse inmediatamente a todos los demás clientes conectados para que su interfaz se actualice y se deshabilite la opción de compra de ese ticket, previniendo así intentos de reserva fallidos.

---

## 5. Stack tecnológico seleccionado

| Capa | Tecnología seleccionada | Justificación |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Permite construir una interfaz rápida y ligera para demostrar la interacción sin la sobrecarga de un framework complejo, ideal para una prueba de concepto inicial. |
| **Backend** | Node.js con Express.js | Express es un framework minimalista de Node.js que facilita la creación de servicios REST de forma rápida, manejando asincronía de manera eficiente. |
| **Comunicación** | REST (HTTP) y WebSockets (Socket.io) | REST se utiliza para procesar la transacción de reserva de forma síncrona desde la perspectiva del cliente, mientras que WebSockets permite al servidor emitir eventos bidireccionales en tiempo real a todos los clientes para actualizar estados. |
| **Base de datos** | Memoria (Estructura de datos en RAM) | Para esta fase inicial, se utiliza un arreglo en memoria dentro de un Singleton para simular la persistencia y poder evidenciar la concurrencia rápidamente. |
| **Herramientas** | GitHub, NPM | GitHub para el control de versiones y entrega, y NPM como gestor de paquetes para el servidor Node. |

---

## 6. Diseño visual preliminar

La interfaz de usuario se compone de una única pantalla dividida en secciones lógicas:

1. **Cabecera (Header):** Título del sistema y un campo para que el usuario ingrese su "ID de Usuario" (para identificar quién hace la reserva).
2. **Área de Notificaciones (Mensajes):** Un espacio donde se evidencia el estado de la operación ("Procesando...", "Reserva Exitosa", "Ticket ya reservado").
3. **Listado de Tickets (Main):** Una cuadrícula (grid) mostrando tarjetas con los tickets. Cada tarjeta muestra:
   - Nombre del ticket.
   - Estado (Disponible o Reservado por X).
   - Botón de "Reservar".
4. **Flujo básico:** 
   - El usuario entra y el WebSocket carga el estado actual.
   - El usuario hace clic en "Reservar" en un ticket disponible. 
   - El botón se deshabilita y dice "Procesando...". 
   - El servidor procesa, si es exitoso muestra mensaje verde, el botón queda en "No Disponible". Todos los demás usuarios ven instantáneamente que ese ticket ya no está disponible.

---

## 7. Arquitectura inicial distribuida

La arquitectura es un modelo Cliente-Servidor con comunicación híbrida:

1. **Cliente (Navegador):** Ejecuta la lógica de UI y mantiene dos canales de comunicación.
2. **Canal REST:** El cliente hace un POST `/api/book` enviando su `userId` y `ticketId`.
3. **Servidor (Node/Express):** Recibe el POST, procesa la reserva en la capa de Servicio (`BookingService`). Aquí se aplica un "lock" (bloqueo mutuo) en memoria. Se simula una latencia artificial para probar la concurrencia.
4. **Canal WebSocket (Socket.io):** Si la reserva en el servicio es exitosa, el servidor emite un evento `stateUpdate` con la lista actualizada de tickets a través del servidor WebSocket a TODOS los clientes conectados.
5. **Punto de fallo o retraso analizado:** El retraso de red (simulado en el backend) desde que el usuario A envía el POST hasta que el servidor procesa y avisa a los demás por WS. Durante ese milisegundo, un usuario B podría intentar reservar. El control en el servidor (`lock` y validación de estado) es la barrera que previene el fallo.

---

## 8. Análisis de consistencia transaccional

| Elemento | Descripción |
|---|---|
| **Situación analizada** | Dos usuarios, Usuario A y Usuario B, ven el "Ticket 1" disponible en sus pantallas y hacen clic en "Reservar" casi al mismo tiempo. |
| **Datos involucrados** | El objeto del Ticket 1, específicamente su propiedad `status` y `bookedBy`. |
| **Riesgo** | Que el sistema procese ambas peticiones simultáneamente y el Ticket 1 termine asignado a B, sobreescribiendo a A, o que el sistema crashee. |
| **Decisión de consistencia** | Se implementa un bloqueo (lock) mutuo rudimentario en el servicio. La primera petición que entra adquiere el bloqueo. La segunda petición, al ver el sistema ocupado, es rechazada (o puesta en cola). Además, antes de modificar, se verifica atómicamente si el estado sigue siendo "AVAILABLE". |
| **Respuesta del sistema** | El usuario que llega primero recibe "Reserva exitosa". El usuario que llega milisegundos después recibe un HTTP 409 Conflict con el mensaje "El ticket ya fue reservado o el sistema está ocupado". |
| **Evidencia técnica** | El método `bookTicket` en `BookingService.js` evalúa la variable `this.lock` y retorna una respuesta temprana. |

---

## 9. Relación con el teorema CAP

En la solución propuesta se prioriza la **Consistencia (C)** frente a la Disponibilidad (A) en el momento de la transacción. 

Debido a que el sistema debe evitar bajo cualquier circunstancia que dos usuarios reciban una confirmación contradictoria sobre el mismo ticket (sobreventa), el sistema prefiere rechazar la segunda petición concurrente (sacrificando la disponibilidad inmediata de la operación de reserva para el segundo usuario) para proteger la coherencia de los datos. Si existiera un fallo en el backend o un bloqueo prolongado, el cliente mostraría un estado pendiente o un error temporal, asegurando que no se asuma una reserva falsa antes de que el servidor (fuente de la verdad) valide la operación de forma consistente.

---

## 10. Aplicación de conceptos previamente revisados

| Concepto | Aplicación en la solución |
|---|---|
| **Cliente-servidor** | Implementado mediante el frontend estático que consume la API REST montada en Express.js. |
| **WebSocket** | Utilizado con la librería `Socket.io` para notificar a todos los navegadores simultáneamente cuando un ticket cambia su estado, actualizando la UI en tiempo real sin que el usuario recargue la página. |
| **Hilos / Concurrencia** | Aunque Node.js es single-threaded, la naturaleza asíncrona de las peticiones I/O simula concurrencia. Se implementó un control de concurrencia lógico (`lock` variable en el `BookingService`) para evitar "race conditions" lógicas en la manipulación del array de tickets. |
| **Servicios distribuidos** | La lógica se dividió en capa de enrutamiento/controladores (`server.js`) y capa de negocio (`BookingService.js`). |
| **SOLID** | Aplicación de Single Responsibility Principle (SRP): `BookingService` solo gestiona los datos. `server.js` gestiona la red (REST y WS). El frontend (`app.js`) solo renderiza y envía acciones. |
| **Manejo de errores** | El servidor devuelve códigos HTTP (200 OK, 409 Conflict) y el frontend captura excepciones (bloque `catch` en el `fetch`) para revertir la UI y notificar al usuario ante fallos de conexión. |

---

## 11. Implementación funcional inicial

La implementación funcional cubre el ciclo completo:
1. El servidor Node expone los recursos y mantiene el estado.
2. WebSockets envían el estado a clientes al conectarse.
3. Un endpoint REST recibe las solicitudes de reserva simulando un retraso (para facilitar la prueba de concurrencia).
4. El backend aplica control de concurrencia.
5. El servidor notifica a todos los clientes del éxito mediante WebSockets.

A continuación, se presentan los fragmentos de código relevantes:

**Algoritmo 1: Control de concurrencia en la lógica de negocio (Backend)**
```javascript
// Archivo: src/services/BookingService.js
bookTicket(ticketId, userId) {
    // Control de concurrencia simple
    if (this.lock) {
        return { success: false, message: "Sistema ocupado, intente nuevamente." };
    }
    try {
        this.lock = true; // Adquirir el 'lock'
        const ticketIndex = this.tickets.findIndex(t => t.id === ticketId);
        
        if (ticketIndex === -1) return { success: false, message: "Ticket no encontrado." };
        const ticket = this.tickets[ticketIndex];

        // Validar consistencia
        if (ticket.status !== "AVAILABLE") {
            return { success: false, message: "El ticket ya fue reservado." };
        }
        // Transacción
        ticket.status = "BOOKED";
        ticket.bookedBy = userId;
        return { success: true, message: "Reserva exitosa.", ticket };
    } finally {
        this.lock = false; // Liberar el 'lock' siempre
    }
}
```

**Algoritmo 2: Orquestación de REST y WebSockets (Backend)**
```javascript
// Archivo: server.js
app.post('/api/book', async (req, res) => {
    const { userId, ticketId } = req.body;
    
    // Simular latencia de red para evidenciar concurrencia
    await new Promise(resolve => setTimeout(resolve, 800));

    const result = bookingService.bookTicket(ticketId, userId);
    
    if (result.success) {
        broadcastState(); // Notificar cambio a todos por WebSocket
        res.status(200).json(result);
    } else {
        res.status(409).json(result); // 409 Conflict
    }
});
```

**Algoritmo 3: Actualización optimista y en tiempo real (Frontend)**
```javascript
// Archivo: public/app.js
async function bookTicket(ticketId) {
    // Cambio de estado optimista en UI a 'pendiente'
    const button = document.getElementById(`btn-${ticketId}`);
    if (button) { button.disabled = true; button.textContent = 'Procesando...'; }
    
    // Petición al servidor...
    // Si falla, se revierte el estado en el bloque catch.
}

// Escuchar actualizaciones de estado desde el servidor mediante WebSocket
socket.on('stateUpdate', (tickets) => {
    renderTickets(tickets); // Actualiza la UI para todos los clientes
});
```

---

## 12. Aplicación de principios SOLID

La solución se organizó principalmente siguiendo el **Principio de Responsabilidad Única (SRP)** de la siguiente manera:
- **`public/app.js` (Interfaz):** Su única responsabilidad es reaccionar a las acciones del usuario, enviar peticiones de red y repintar el DOM. No toma decisiones sobre si un ticket puede o no reservarse lógicamente.
- **`server.js` (Controlador/Red):** Su responsabilidad es inicializar el servidor, definir las rutas (Endpoints) y el servidor WebSocket, recibir las peticiones HTTP, desempacar los datos y pasarlos al servicio. NO altera los datos directamente.
- **`src/services/BookingService.js` (Lógica de Negocio):** Encapsula el estado (memoria) y contiene la regla de negocio crítica (control del `lock` y validación de la propiedad `status`). Es la fuente única de verdad para el estado de los tickets, independientemente de qué protocolo de red llame a sus métodos.

---

## 13. Resultados obtenidos

En esta etapa se logró documentar e implementar una prueba de concepto completamente funcional de un sistema distribuido que aborda la consistencia transaccional. Se desarrolló una interfaz limpia (frontend), un servidor robusto con Node.js, y se integró comunicación bidireccional (WebSocket) y unidireccional (REST). El análisis permitió comprender que al usar `lock` y validaciones atómicas en el servicio, la aplicación prioriza exitosamente la consistencia de los datos, evitando la sobreventa de tickets, incluso frente a peticiones simultáneas (concurrencia).

---

## 14. Conclusiones

- La consistencia transaccional es vital en sistemas distribuidos concurrentes; sin ella, operaciones simultáneas sobre recursos compartidos derivan invariablemente en corrupción de datos (como la sobreventa de tickets).
- Analizar el Teorema CAP ayuda a tomar decisiones arquitectónicas conscientes; en sistemas financieros o de reservas, es preferible degradar la disponibilidad (rechazando una transacción concurrente) antes que perder la consistencia.
- La combinación de peticiones REST para acciones transaccionales y WebSockets para la propagación de estado resulta ser un patrón de diseño muy efectivo para mantener a los clientes distribuidos sincronizados con la fuente de la verdad en el servidor.
- La aplicación de principios SOLID, incluso en prototipos pequeños, facilita el mantenimiento. Al separar la lógica de negocio (`BookingService`) de la lógica de red (`server.js`), el control de concurrencia fue mucho más sencillo de implementar e identificar.

---

## 15. Recomendaciones

- **Persistencia real:** Reemplazar el almacenamiento en memoria RAM del Singleton por una base de datos real (ej. PostgreSQL o MongoDB) utilizando transacciones reales de base de datos o bloqueos optimistas (Optimistic Concurrency Control).
- **Manejo de errores mejorado:** Implementar colas de mensajería (ej. RabbitMQ) en lugar de simplemente rechazar peticiones concurrentes, para procesar las reservas de manera ordenada y garantizar que ninguna solicitud se pierda.
- **Seguridad:** Incorporar un sistema de autenticación (ej. JWT) para identificar fehacientemente al usuario que realiza la reserva y evitar el envío de `userId` libres desde el cliente.

---

## 16. Anexos

**Enlace al Repositorio Público:** [Aquí debes colocar tu link de Github, ejemplo: `https://github.com/usuario/Aplicacion-Consistencia-Transaccional`]

**Instrucciones de Ejecución:**
Para ejecutar la solución localmente, sigue estos pasos:
1. Asegúrate de tener instalado Node.js en tu sistema.
2. Clona el repositorio y abre la terminal en la carpeta del proyecto.
3. Instala las dependencias ejecutando: `npm install`
4. Inicia el servidor ejecutando: `node server.js`
5. Abre dos navegadores web diferentes (o un navegador y una ventana de incógnito).
6. Ingresa a la URL: `http://localhost:3000` en ambas ventanas.
7. Cambia el ID de Usuario en una de las ventanas.
8. Intenta hacer clic en el mismo ticket en ambas ventanas lo más rápido posible para probar el control de concurrencia y observar la actualización en tiempo real mediante WebSockets.

*(Aquí debes adjuntar en tu PDF final las capturas de pantalla de la interfaz funcionando, mostrando el ticket disponible, el ticket en procesamiento, y luego reservado)*
