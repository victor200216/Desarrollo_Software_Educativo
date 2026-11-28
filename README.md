# Aritmética Interactiva · I.E. Sagrado Corazón de Jesús

Software educativo para el aprendizaje y práctica de las cuatro operaciones básicas (suma, resta, multiplicación y división) dirigido a estudiantes de 3° de primaria, con panel de seguimiento para docentes. Desarrollado con Node.js, Express, MySQL y Frontend SPA (HTML5/CSS3/JS Vanilla) servido desde `public/`.

## Características y Seguridad Implementada
- **Autenticación con JWT (JSON Web Tokens):** Sesiones sin estado con expiración de 8 horas, seguras ante reinicios del servidor.
- **Protección contra Fuerza Bruta:** Limitación de tasa (`express-rate-limit`) en los endpoints de inicio de sesión (máximo 15 intentos cada 15 min).
- **Hardening de Cabeceras HTTP:** Implementación de `helmet` con política de seguridad de contenido (CSP) configurada para Google Fonts y scripts locales.
- **Contraseñas Seguras:** Hasheo de contraseñas de docentes mediante `bcrypt` (costo 10) desde el archivo de siembra (`.sql`).
- **Gamificación Justa:** Reglas de cálculo de puntos y estrellas en backend basadas estrictamente en aciertos reales (`aciertos * 10 pts` y `aciertos * 3 estrellas`). Cuentas nuevas inician en Nivel 1 con 0 puntos, 0 estrellas y 0 aciertos.
- **Panel Docente Completo:** Vista exclusiva para docentes con listado ordenable por puntos, nivel o estrellas (ascendente/descendente) y modal con desglose detallado de precisión y aciertos por operación.

## Puesta en Marcha
1. Importa la base de datos en MySQL (HeidiSQL, phpMyAdmin o terminal):
   ```bash
   mysql -u root -p < db/Base_de_Datos.sql
   ```
2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```
3. Configura las variables de entorno en el archivo `.env`:
   ```bash
   cp .env.example .env
   ```
   (Asegúrate de configurar `DB_PASSWORD` y `JWT_SECRET`).
4. Inicia la aplicación:
   ```bash
   npm start
   ```
5. Abre en tu navegador: [http://localhost:3000](http://localhost:3000)

## Credenciales Docente de Prueba
- **Correo:** `profesor@sagrado.edu.co`
- **Contraseña:** `123456`
*(El acceso docente se encuentra disponible directamente desde el botón "👨‍🏫 Acceso Docente" en la pantalla de inicio).*

## Endpoints de la API REST
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/estudiantes/registro` | Público | Crea un nuevo estudiante (inicia estrictamente en nivel 1, 0 pts, 0 estrellas) |
| `POST` | `/api/estudiantes/login` | Público (Rate limited) | Autenticación de estudiante mediante número de documento (10 dígitos) |
| `GET` | `/api/estudiantes/yo` | Estudiante (JWT) | Perfil completo del estudiante autenticado con su progreso por operación |
| `PUT` | `/api/estudiantes/avatar` | Estudiante (JWT) | Actualiza el avatar del estudiante (`M`, `MR`, `7`, `★`) |
| `POST` | `/api/progreso` | Estudiante (JWT) | Guarda un reto resuelto y calcula puntos, estrellas y nivel en el servidor |
| `GET` | `/api/ranking` | Público | Top exploradores ordenados por puntos y estrellas |
| `POST` | `/api/docente/login` | Público (Rate limited) | Autenticación docente por correo y contraseña |
| `POST` | `/api/docente/logout` | Docente (JWT) | Cierre de sesión docente |
| `GET` | `/api/docente/estudiantes` | Docente (JWT) | Lista de estudiantes con soporte de ordenamiento (`?orden=puntos\|nivel\|estrellas&dir=asc\|desc`) |
| `GET` | `/api/docente/estudiantes/:id` | Docente (JWT) | Detalle y desglose pedagógico por operación del estudiante especificado |
