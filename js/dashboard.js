// js/dashboard.js
document.addEventListener("DOMContentLoaded", () => {

    // Mostrar nombre y hora
    const sesion = JSON.parse(sessionStorage.getItem("usuario_milos"));
    const nombreCajero = sesion?.nombre || "Cajero";

    // Inserta esto en tu HTML mediante JS o ten un elemento <div id="welcome-msg"></div>
    const welcomeDiv = document.createElement("div");
    welcomeDiv.className = "cajero-info";
    welcomeDiv.innerHTML = `<h3>Hola, ${nombreCajero}</h3><p id="clock"></p>`;
    document.querySelector(".dash-header").prepend(welcomeDiv);

    setInterval(() => {
        document.getElementById("clock").textContent = new Date().toLocaleTimeString();
    }, 1000);

    // 0. CAPA DE PROTECCIÓN Y SESIÓN
    const sesionActiva = JSON.parse(sessionStorage.getItem("usuario_milos"));
    if (!sesionActiva) {
        window.location.replace("login.html");
        return;
    }

    // Botón Salir
    const btnCerrar = document.getElementById("btn-cerrar-sesion");
    if (btnCerrar) {
        btnCerrar.addEventListener("click", () => {
            sessionStorage.removeItem("usuario_milos");
            window.location.replace("login.html");
        });
    }

    const columnasDom = {
        'Pendiente': document.getElementById("lista-pendiente"),
        'En preparación': document.getElementById("lista-preparacion"),
        'En camino': document.getElementById("lista-camino"),
        'Entregado': document.getElementById("lista-entregado")
    };

    const contadoresDom = {
        'Pendiente': document.getElementById("count-pendiente"),
        'En preparación': document.getElementById("count-preparacion"),
        'En camino': document.getElementById("count-camino"),
        'Entregado': document.getElementById("count-entregado")
    };

    // 1. LÓGICA DE ACTUALIZACIÓN REFORZADA
        async function actualizarEstadoPedido(idPedido, nuevoEstado) {
        // 1. Convertimos a BigInt para asegurar precisión de 64 bits
        const idBigInt = BigInt(idPedido);
        
        console.log(`DEBUG: Intentando actualizar ID ${idBigInt.toString()} a ${nuevoEstado}`);

        try {
            // Usamos .from().update().eq() pero forzando el tipo
            const { data, error } = await supabaseClient
                .from('pedidos')
                .update({ estado_pedido: nuevoEstado })
                .eq('id_pedido', idBigInt.toString()) // PostgREST prefiere los BigInt como strings
                .select();

            if (error) {
                console.error("Error SQL:", error);
                return;
            }

            if (!data || data.length === 0) {
                console.warn("Fallo: La base de datos no encontró el ID. Intentando alternativa...");
                
                // ALTERNATIVA DE EMERGENCIA: Si el .update().eq() falla, usamos RPC o filtro directo
                // Pero primero, intenta esto: ¿Quizás la columna no se llama id_pedido?
            } else {
                console.log("¡ÉXITO! Fila actualizada.");
            }
        } catch (err) {
            console.error("Error inesperado:", err);
        }
    }

    // 2. CARGA INICIAL
    async function cargarPedidosIniciales() {
        console.log("Iniciando carga de pedidos...");
        
        // Esta consulta trae el pedido, el cliente, y los productos asociados
        const { data, error } = await supabaseClient
            .from('pedidos')
            .select(`
                id_pedido, 
                estado_pedido, 
                direccion_envio, 
                fecha_hora, 
                tipo_entrega,
                clientes(nombre),
                detalles_pedidos(
                    cantidad,
                    productos(nombre)
                )
            `);

        if (error) {
            console.error("ERROR EN SELECT:", error);
            return;
        }

        if (!data || data.length === 0) {
            console.warn("La tabla 'pedidos' está vacía.");
        } else {
            Object.values(columnasDom).forEach(div => div.innerHTML = "");
            data.forEach(p => insertarTarjetaEnPantalla(p));
            actualizarContadores();
        }
    }

    async function cargarInventario() {
        const { data: productos, error } = await supabaseClient
            .from('productos')
            .select('*');

        if (error) {
            console.error("Error al cargar inventario:", error);
            return;
        }

        const lista = document.getElementById("lista-inventario");
        lista.innerHTML = "";

        productos.forEach(prod => {
            // AQUÍ ESTÁ EL CAMBIO: Usamos prod.id_producto
            const item = document.createElement("div");
            item.className = `producto-item ${prod.disponible ? '' : 'agotado'}`;
            // En js/dashboard.js, dentro de cargarInventario:
            item.innerHTML = `
                <span>${prod.nombre}</span>
                <button class="btn-toggle" data-id="${prod.id_producto}" data-estado="${prod.disponible}">
                    ${prod.disponible ? 'Desactivar' : 'Activar'}
                </button>
            `;
            lista.appendChild(item);
        });
    }

    // Función global para el botón
    window.toggleDisponibilidad = async (id, estadoActual) => {
        // AQUÍ ESTÁ EL CAMBIO: Filtramos por 'id_producto'
        const { error } = await supabaseClient
            .from('productos')
            .update({ disponible: !estadoActual })
            .eq('id_producto', id); 

        if (error) {
            console.error("Error al actualizar:", error);
        } else {
            cargarInventario(); // Recarga la lista correctamente
        }
    };

    // 3. CONSTRUCCIÓN DE TARJETAS
    function insertarTarjetaEnPantalla(pedido) {
        const contenedor = columnasDom[pedido.estado_pedido];
        if (!contenedor) return;

        const listaProductos = pedido.detalles_pedidos?.map(item => 
            `<li style="margin-left: 20px;">${item.cantidad}x ${item.productos?.nombre || 'Producto'}</li>`
        ).join('') || '<li>Sin productos</li>';

        const tarjeta = document.createElement("div");
        tarjeta.className = "pedido-card";
        tarjeta.id = `card-id-${pedido.id_pedido}`;
        tarjeta.draggable = true;
        tarjeta.dataset.id = pedido.id_pedido;
        
        tarjeta.addEventListener("dragstart", (e) => {
            e.dataTransfer.setData("text/plain", pedido.id_pedido);
        });

        const esDomicilio = pedido.tipo_entrega === "Envío a domicilio";
        let btnHtml = "";
        
        if (pedido.estado_pedido === "Pendiente") {
            btnHtml = `<button class="btn-cambio-estado" data-id="${pedido.id_pedido}" data-siguiente="En preparación">Empezar a Preparar</button>`;
        } else if (pedido.estado_pedido === "En preparación") {
            const sig = esDomicilio ? "En camino" : "Entregado";
            const txt = esDomicilio ? "Despachar Repartidor" : "Marcar como Entregado";
            btnHtml = `<button class="btn-cambio-estado" data-id="${pedido.id_pedido}" data-siguiente="${sig}">${txt}</button>`;
        } else if (pedido.estado_pedido === "En camino") {
            btnHtml = `<button class="btn-cambio-estado" data-id="${pedido.id_pedido}" data-siguiente="Entregado">Marcar como Entregado</button>`;
        }

        const hora = pedido.fecha_hora ? new Date(pedido.fecha_hora).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '--:--';
        
        tarjeta.innerHTML = `
            <div class="card-meta">
                <strong>ORDEN #${pedido.id_pedido}</strong>
            </div>
            <h4>${pedido.clientes?.nombre || 'Cliente'}</h4>
            <p style="font-size: 0.8rem; color: #64748b;">${pedido.direccion_envio}</p>
            <div class="pedido-items">
                <p><strong>Productos:</strong></p>
                <ul>${listaProductos}</ul>
            </div>
            <div class="card-acciones">${btnHtml}</div>
        `;
        contenedor.appendChild(tarjeta);
    }

    // 4. EVENTOS (Click y Drag)
    document.body.addEventListener("click", (e) => {
        const btn = e.target.closest(".btn-cambio-estado");
        if (btn) actualizarEstadoPedido(btn.dataset.id, btn.dataset.siguiente);
    });

    document.querySelectorAll(".kanban-column").forEach(col => {
        col.addEventListener("dragover", (e) => e.preventDefault());
        col.addEventListener("drop", (e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain");
            const nuevoEstado = col.getAttribute("data-estado");
            if (id && nuevoEstado) actualizarEstadoPedido(id, nuevoEstado);
        });
    });

    // 5. REALTIME (Sincronización automática)
    supabaseClient.channel('realtime-pedidos')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, async (payload) => {
            // Eliminar tarjeta vieja
            const id = payload.new?.id_pedido || payload.old?.id_pedido;
            const el = document.getElementById(`card-id-${id}`);
            if (el) el.remove();
            
            // Si es un cambio activo, volver a traer el dato fresco
            if (payload.eventType !== 'DELETE' && payload.new?.estado_pedido !== 'Entregado') {
                const { data: p } = await supabaseClient.from('pedidos')
                    .select('id_pedido, total_pagar, direccion_envio, estado_pedido, fecha_hora, tipo_entrega, clientes(nombre, telefono)')
                    .eq('id_pedido', payload.new.id_pedido).single();
                if (p) insertarTarjetaEnPantalla(p);
            }
            actualizarContadores();
        }).subscribe();

    function actualizarContadores() {
        Object.keys(columnasDom).forEach(estado => {
            if (contadoresDom[estado] && columnasDom[estado]) {
                contadoresDom[estado].textContent = columnasDom[estado].children.length;
            }
        });
    }
    // En lugar de tener código suelto con await:
// const data = await supabaseClient.from(...); 

// Haz esto:
async function initDashboard() {
    try {
        const { data, error } = await supabaseClient
            .from('pedidos')
            .select('*');
        
        if (error) throw error;
        console.log("Datos cargados:", data);
        // Aquí llamas a tus otras funciones
    } catch (err) {
        console.error("Error al iniciar:", err);
    }
}

    // En tu archivo dashboard.js, dentro de la función de listener que creaste:
    document.getElementById("lista-inventario").addEventListener("click", async (e) => {
        if (e.target.classList.contains("btn-toggle")) {
            const id = e.target.dataset.id;
            const estadoActual = e.target.dataset.estado === "true";

            // Llamada a la función segura
            const { error } = await supabaseClient.rpc('actualizar_disponibilidad_producto', { 
                p_id: id, 
                p_estado: !estadoActual 
            });

            if (error) {
                console.error("Error al actualizar mediante RPC:", error);
            } else {
                cargarInventario();
            }
        }
    });


cargarPedidosIniciales();

// AGREGA ESTA LÍNEA PARA QUE CARGUE EL INVENTARIO
cargarInventario();
// Y finalmente, ejecuta la función:
initDashboard();

});