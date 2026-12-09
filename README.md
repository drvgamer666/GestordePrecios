# Mi gestor de gastos (React + Supabase + Vercel)

Salario, ingresos extra, gastos fijos y variables con categorías, deudas con abonos, perfil,
gráficas y un asesor de recortes. Cada usuario ve solo sus datos (Row Level Security).

## 1. Supabase (base de datos y usuarios)
1. Entra a https://supabase.com y crea un proyecto (guarda la contraseña de la base de datos).
2. Menú **SQL Editor** → **New query** → pega TODO el contenido de `supabase/schema.sql` → **Run**.
   - Si ya habías ejecutado una versión anterior, ejecuta `supabase/migracion.sql` en su lugar.
3. Menú **Project Settings → API Keys**: copia la **Project URL** y la **Publishable key** (`sb_publishable_...`).
   Nunca uses la *secret key* en esta app.
4. Para la primera prueba: **Authentication → Sign In / Providers → Email** y desactiva **Confirm email**.
   (El correo de confirmación integrado de Supabase es muy limitado.)

## Crear cuentas (registro)
La pantalla de entrada ya trae **Crear cuenta** (nombre, correo, teléfono opcional, contraseña con indicador de seguridad)
y **¿Olvidaste tu contraseña?**. Para que funcionen en producción:
- Con **Confirm email** activado, cada persona recibe un correo y debe confirmarlo. Para pruebas puedes desactivarlo.
- La URL de Vercel debe estar en **Authentication → URL Configuration** (Site URL y Redirect URLs); los enlaces de confirmación y de recuperar contraseña regresan allí.
- El correo integrado de Supabase es solo para pruebas y tiene límites bajos. Para uso real configura un SMTP propio en **Authentication → Emails → SMTP Settings**.
- El nombre y el teléfono del registro se copian solos al perfil la primera vez que la persona entra.

## 2. Probar en tu computador (opcional)
Necesitas Node.js 18+.
```
npm install
cp .env.example .env      # pega tu URL y tu publishable key
npm run dev               # abre http://localhost:5173
```

## 3. Subir a GitHub
1. Crea un repositorio en https://github.com/new
2. **Add file → Upload files** y arrastra el contenido de la carpeta (sin `node_modules` ni `.env`).

## 4. Desplegar en Vercel
1. https://vercel.com → **Add New → Project** → importa el repositorio.
2. Framework: **Vite** (se detecta solo). Build: `npm run build`. Output: `dist`.
3. En **Environment Variables** agrega:
   - `VITE_SUPABASE_URL` = tu Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = tu publishable key
4. **Deploy**. Si cambias variables después, haz **Redeploy** (solo se aplican en un deploy nuevo).

## 5. Conectar Auth con tu URL de Vercel
En Supabase → **Authentication → URL Configuration**: pon tu URL de Vercel en **Site URL**
y agrégala también en **Redirect URLs**.

## Si algo falla
| Síntoma | Causa y solución |
|---|---|
| Página en blanco o "Invalid API key" | Faltan o están mal las variables en Vercel. Corrígelas y haz Redeploy |
| Error `42501 permission denied for table` | Faltan los permisos: ejecuta el bloque `grant` del final de `schema.sql` |
| "relation ... does not exist" | No se ejecutó el schema, o falló a la mitad. Revísalo en SQL Editor |
| No llega el correo de confirmación | Desactiva "Confirm email" (paso 1.4) o configura un SMTP propio |
| Los datos no se guardan | Abre la consola del navegador (F12) y mira el mensaje de error |

## App instalable en el celular
En Chrome (Android) usa **Instalar app / Agregar a pantalla de inicio**; en iPhone, Safari → Compartir → **Agregar a inicio**.

## Si actualizas desde una versión anterior
Ejecuta `supabase/migracion.sql` otra vez (es seguro repetirlo): agrega presupuestos, metas, pagos de cuotas y fechas de inicio/fin de los fijos.
