// js/order.js
document.addEventListener("DOMContentLoaded", () => {
    const detallesCarrito = document.getElementById("detalles-carrito");
    const totalOrden = document.getElementById("total-orden");
    const carritoVacioMsg = document.getElementById("carrito-vacio-msg");
    const tablaCarrito = document.getElementById("tabla-carrito");
    const alertaMayoreo = document.getElementById("alerta-mayoreo");
    const formDespacho = document.getElementById("form-despacho-pedido");
    const contadorCarrito = document.getElementById("contador-carrito");
    const inputNombre = document.getElementById("cliente-nombre");
    
    // Elementos de visibilidad dinámica
    const selectTipoEntrega = document.getElementById("tipo-entrega");
    const contenedorDireccion = document.getElementById("contenedor-direccion");
    const inputDireccion = document.getElementById("cliente-direccion");
    const selectMetodoPago = document.getElementById("metodo-pago");
    const infoEfectivo = document.getElementById("info-efectivo");
    const infoTransferencia = document.getElementById("info-transferencia");

    // ==========================================================================
    // LÓGICA DE VISIBILIDAD DE CAMPOS
    // ==========================================================================
    
    // Entrega
    if (selectTipoEntrega && contenedorDireccion && inputDireccion) {
        function evaluarVisibilidadDireccion() {
            const esDomicilio = selectTipoEntrega.value === "Domicilio";
            contenedorDireccion.style.display = esDomicilio ? "block" : "none";
            esDomicilio ? inputDireccion.setAttribute("required", "required") : inputDireccion.removeAttribute("required");
            if (!esDomicilio) inputDireccion.value = "";
        }
        selectTipoEntrega.addEventListener("change", evaluarVisibilidadDireccion);
        evaluarVisibilidadDireccion();
    }

    // Pago
    if (selectMetodoPago && infoEfectivo && infoTransferencia) {
        selectMetodoPago.addEventListener("change", () => {
            const esTransferencia = selectMetodoPago.value === "Transferencia";
            infoEfectivo.style.display = esTransferencia ? "none" : "block";
            infoTransferencia.style.display = esTransferencia ? "block" : "none";
        });
    }

    // ==========================================================================
    // RENDERIZADO Y SEGURIDAD
    // ==========================================================================
    function sanitizarTexto(texto) {
        if (!texto) return "";
        return texto.replace(/[<>"]/g, "").trim();
    }

    function renderizarCarrito() {
        const carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
        
        if (contadorCarrito) contadorCarrito.textContent = carrito.reduce((a, b) => a + b.cantidad, 0);

        if (carrito.length === 0) {
            if (tablaCarrito) tablaCarrito.style.display = "none";
            if (carritoVacioMsg) carritoVacioMsg.style.display = "block";
            if (formDespacho) formDespacho.style.display = "none";
            return;
        }

        if (tablaCarrito) tablaCarrito.style.display = "table";
        if (carritoVacioMsg) carritoVacioMsg.style.display = "none";
        if (formDespacho) formDespacho.style.display = "block";

        detallesCarrito.innerHTML = "";
        let subtotalAcumulado = 0;
        let detectarMayoreo = false;

        carrito.forEach((item, index) => {
            subtotalAcumulado += (item.precio * item.cantidad);
            if (item.cantidad > 10) detectarMayoreo = true;

            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td data-label="Producto"><strong>${item.nombre}</strong></td>
                <td data-label="Precio">$${Number(item.precio).toFixed(2)}</td>
                <td data-label="Cantidad"><input type="number" class="input-cantidad-cambio" data-index="${index}" min="1" value="${item.cantidad}"></td>
                <td data-label="Total">$${(item.precio * item.cantidad).toFixed(2)}</td>
                <td data-label="Acción"><button class="btn btn-eliminar" data-index="${index}">Eliminar</button></td>
            `;
            detallesCarrito.appendChild(fila);
        });

        if (totalOrden) totalOrden.textContent = `$${subtotalAcumulado.toFixed(2)}`;
        if (alertaMayoreo) alertaMayoreo.style.display = detectarMayoreo ? "block" : "none";

        // Bloqueo de formulario si es mayoreo
        const inputsForm = formDespacho.querySelectorAll('input, select, textarea, button[type="submit"]');
        inputsForm.forEach(el => el.disabled = detectarMayoreo);
    }

    // Delegación de eventos del carrito (sin cambios en tu lógica original)
    detallesCarrito.addEventListener("change", (e) => {
        if (e.target.classList.contains("input-cantidad-cambio")) {
            let carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
            carrito[e.target.dataset.index].cantidad = parseInt(e.target.value) || 1;
            localStorage.setItem("carrito_milos", JSON.stringify(carrito));
            renderizarCarrito();
        }
    });

    detallesCarrito.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-eliminar")) {
            let carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
            carrito.splice(e.target.dataset.index, 1);
            localStorage.setItem("carrito_milos", JSON.stringify(carrito));
            renderizarCarrito();
        }
    });

    renderizarCarrito();

    // ==========================================================================
    // PROCESAMIENTO DEL PEDIDO
    // ==========================================================================
    formDespacho.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = formDespacho.querySelector('button[type="submit"]');
        submitBtn.disabled = true;

        const carrito = JSON.parse(localStorage.getItem("carrito_milos")) || [];
        const nombreCliente = sanitizarTexto(document.getElementById("cliente-nombre").value);
        const telefonoCliente = document.getElementById("cliente-telefono").value.trim();
        const tipoEntrega = document.getElementById("tipo-entrega").value;
        const totalPagar = carrito.reduce((a, b) => a + (b.precio * b.cantidad), 0);

        try {
            const { data: cliente, error: errorCliente } = await supabaseClient
                .from('clientes')
                .upsert({ nombre: nombreCliente, telefono: telefonoCliente }, { onConflict: 'telefono' })
                .select().single();

            if (errorCliente) throw errorCliente;

            const { data: pedido, error: errorPedido } = await supabaseClient
                .from('pedidos')
                .insert([{
                    id_cliente: cliente.id_cliente,
                    id_usuario: 2,
                    total_pagar: totalPagar,
                    tipo_entrega: tipoEntrega,
                    direccion_envio: tipoEntrega === "Domicilio" ? document.getElementById("cliente-direccion").value : "N/A",
                    metodo_pago: document.getElementById("metodo-pago").value,
                    estado_pedido: 'Pendiente'
                }])
                .select('id_pedido').single();

            if (errorPedido) throw errorPedido;

            await supabaseClient.from('detalles_pedidos').insert(
                carrito.map(item => ({ id_pedido: pedido.id_pedido, id_producto: parseInt(item.id), cantidad: item.cantidad, precio_unitario_historico: item.precio }))
            );

            // ÉXITO: Reemplazo de UI en lugar de Alert
            document.querySelector(".carrito-layout").innerHTML = `
                <div class="ticket-confirmacion">
                    <div class="ticket-header">
                        <i class="fa-solid fa-receipt"></i>
                        <h2>¡Pedido Confirmado!</h2>
                    </div>
                    <div class="ticket-body">
                        <p>Tu orden ha sido recibida correctamente.</p>
                        <div class="ticket-id">#${pedido.id_pedido}</div>
                        <p>Estamos preparando todo en cocina.</p>
                    </div>
                    <div class="ticket-footer" style="display: flex; flex-direction: column; gap: 12px; margin-top: 20px;">
                        <a href="seguimiento.html?id=${pedido.id_pedido}" class="btn-premium btn-seguimiento">
                            <i class="fa-solid fa-truck-fast"></i> Ver estado en tiempo real
                        </a>
                        <a href="menu.html" class="btn-premium btn-menu">
                            <i class="fa-solid fa-pizza-slice"></i> Hacer otro pedido
                        </a>
                    </div>
                </div>
            `;
            localStorage.removeItem("carrito_milos");

        } catch (err) {
            console.error(err);
            alert(`Error al enviar: ${err.message}`);
            submitBtn.disabled = false;
        }
    });
});