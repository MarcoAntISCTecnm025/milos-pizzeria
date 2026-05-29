// js/menu.js
document.addEventListener("DOMContentLoaded", async () => {
    // 1. Consultar productos disponibles en la base de datos de Supabase
    const { data: productos, error } = await supabaseClient
        .from('productos')
        .select('*')
        .eq('disponible', true);

    if (error) {
        console.error("Error al conectar o consultar productos en Supabase:", error);
        return;
    }

    // 2. Renderizar las tarjetas de forma dinámica
    const menuGrid = document.querySelector(".menu-grid");
    if (menuGrid && productos) {
        menuGrid.innerHTML = ""; // Limpia el mensaje de carga
        
        productos.forEach(producto => {
            // Mapeo automático de imágenes locales según el nombre de la pizza en la BD
            let rutaImagen = "img/pizza-default.jpg"; // Por si acaso hay una pizza nueva
            
            const nombreNormalizado = producto.nombre.toLowerCase();
            
            if (nombreNormalizado.includes("pepperoni")) {
                rutaImagen = "img/pizza-pepperoni.jpg";
            } else if (nombreNormalizado.includes("mexicana")) {
                rutaImagen = "img/pizza-mexicana.jpg";
            } else if (nombreNormalizado.includes("hawaiana")) {
                rutaImagen = "img/pizza-hawaiana.jpg";
            }

            const pizzaCard = document.createElement("article");
            pizzaCard.className = "pizza-card";
            pizzaCard.innerHTML = `
                <img src="${rutaImagen}" alt="${producto.nombre}" class="pizza-img">
                <h3>${producto.nombre}</h3>
                <p>${producto.descripcion || 'Sin descripción disponible.'}</p>
                <span class="price">$${Number(producto.precio).toFixed(2)}</span>
                <button class="btn btn-agregar" data-pizza="${producto.nombre}">Agregar al Carrito</button>
            `;
            menuGrid.appendChild(pizzaCard);
        });
    }

    // 3. Capturar el clic del botón para redirigir mandando el parámetro en la URL
    document.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-agregar")) {
            const pizzaName = e.target.getAttribute("data-pizza");
            const securePizzaParam = encodeURIComponent(pizzaName);
            window.location.href = `contacto.html?pizza=${securePizzaParam}`;
        }
    });
});