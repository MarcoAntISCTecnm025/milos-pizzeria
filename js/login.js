// js/login.js
document.addEventListener("DOMContentLoaded", () => {
    // Vinculación exacta con los IDs de tu login.html original
    const formLogin = document.getElementById("loginForm");
    const errorMsg = document.getElementById("error-msg");

    if (formLogin) {
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            // Limpiar mensajes de error previos
            if (errorMsg) errorMsg.textContent = "";

            const correo = document.getElementById("username").value.trim();
            const contrasena = document.getElementById("password").value;

            try {
                // Cambiamos .single() por una estructura basada en arreglos normales, 
                // que maneja mejor las respuestas vacías sin levantar excepciones HTTP 406
                const { data: usuariosEncontrados, error } = await supabaseClient
                    .from('usuarios') 
                    .select('nombre_completo, correo_electronico, contrasena_cifrada, rol')
                    .eq('correo_electronico', correo); // Quitamos el .single() del final

                if (error) throw error;

                // Validamos manualmente si el arreglo regresó vacío
                if (!usuariosEncontrados || usuariosEncontrados.length === 0) {
                    throw new Error("El correo electrónico ingresado no está registrado.");
                }

                // Tomamos el primer registro que coincida de forma segura
                const usuario = usuariosEncontrados[0];

                // 3. Validación de credencial 
                if (usuario.contrasena_cifrada !== contrasena) {
                    throw new Error("La contraseña es incorrecta. Inténtalo de nuevo.");
                }

                // 4. Filtro de Autorización por Rol
                const rolNormalizado = usuario.rol.toLowerCase();
                if (rolNormalizado !== "cajero" && rolNormalizado !== "administrador") {
                    throw new Error("Acceso denegado. Este panel es exclusivo para personal de sucursal.");
                }

                // 5. Éxito: Guardar sesión
                sessionStorage.setItem("usuario_milos", JSON.stringify({
                    nombre: usuario.nombre_completo,
                    rol: usuario.rol
                }));

                window.location.href = "dashboard.html";

            } catch (err) {
                console.error("Fallo en el proceso de autenticación:", err);
                
                // Imprimir el error en tu etiqueta <p id="error-msg"> ya existente
                if (errorMsg) {
                    errorMsg.textContent = err.message || "Error de comunicación con el servidor de base de datos.";
                }
            }
        });
    }
});