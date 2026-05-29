// js/order.js
document.addEventListener("DOMContentLoaded", () => {
    const pizzaSelect = document.getElementById("pizza-tipo");
    const orderForm = document.querySelector(".order-form");

    const params = new URLSearchParams(window.location.search);
    const pizzaParam = params.get("pizza");

    if (pizzaParam && pizzaSelect) {
        const optionToSelect = Array.from(pizzaSelect.options).find(
            option => option.text.toLowerCase() === pizzaParam.toLowerCase() ||
                      option.value.toLowerCase() === pizzaParam.toLowerCase()
        );
        if (optionToSelect) optionToSelect.selected = true;
    }

    if (orderForm) {
        orderForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const nombreCliente = document.getElementById("cliente-nombre").value.trim();
            const direccionEnvio = document.getElementById("cliente-direccion").value.trim();
            const pizzaSeleccionada = pizzaSelect.value;
            const telefonoSimulado = "442" + Math.floor(1000000 + Math.random() * 9000000);

            try {
                // Usamos supabaseClient para todas las llamadas
                const { data: cliente, error: errorCliente } = await supabaseClient
                    .from('clientes')
                    .insert([{ nombre: nombreCliente, telefono: telefonoSimulado }])
                    .select()
                    .single();

                if (errorCliente) throw errorCliente;

                const { data: producto, error: errorProd } = await supabaseClient
                    .from('productos')
                    .select('*')
                    .eq('nombre', pizzaSeleccionada)
                    .single();

                if (errorProd) throw errorProd;

                const { data: pedido, error: errorPedido } = await supabaseClient
                    .from('pedidos')
                    .insert([{
                        id_cliente: cliente.id_cliente,
                        id_usuario: 2, 
                        total_pagar: producto.precio,
                        tipo_entrega: 'Domicilio',
                        direccion_envio: direccionEnvio,
                        metodo_pago: 'Efectivo',
                        estado_pedido: 'Pendiente'
                    }])
                    .select()
                    .single();

                if (errorPedido) throw errorPedido;

                const { error: errorDetalle } = await supabaseClient
                    .from('detalles_pedidos')
                    .insert([{
                        id_pedido: pedido.id_pedido,
                        id_producto: producto.id_producto,
                        cantidad: 1,
                        precio_unitario_historico: producto.precio
                    }]);

                if (errorDetalle) throw errorDetalle;

                alert(`¡Pedido #00${pedido.id_pedido} registrado con éxito en Supabase!`);
                orderForm.reset();

            } catch (err) {
                console.error("Error procesando la comanda en Supabase:", err);
                alert("Ocurrió un error al guardar tu pedido en la base de datos.");
            }
        });
    }
});