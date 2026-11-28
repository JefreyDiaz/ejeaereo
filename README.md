# Eje Aéreo

Landing de Eje Aéreo + tours 360 de lotes con panel de administración.

- `/` → landing (muestra los tours publicados)
- `/tour/<enlace>` → tour 360 público de un proyecto
- `/admin` → panel (requiere iniciar sesión)
- Cualquier otra dirección → vuelve a la landing

Hecho con Next.js 16 (App Router), TypeScript, Tailwind 4, Supabase y Pannellum.

## 1. Instalar y correr

```bash
npm install
npm run dev
```

Abre http://localhost:3000

## 2. Configurar Supabase (una sola vez)

1. Crea un proyecto en https://supabase.com (plan gratis).
2. **Base de datos:** abre *SQL Editor*, pega todo el archivo
   `supabase/migrations/20261128000000_init.sql` y dale *Run*.
   (Si usas la CLI de Supabase: `supabase link` y luego `supabase db push`.)
3. **Tu usuario:** *Authentication → Users → Add user → Create new user* con tu correo y
   contraseña (marca "Auto Confirm User").
4. **Hazte administrador:** en *SQL Editor* corre (con tu correo):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'tu-correo@ejemplo.com';
   ```
5. **Cierra el registro público:** *Authentication → Sign In / Providers →* desactiva
   "Allow new users to sign up".
6. **Claves:** en *Project Settings → API* copia la URL y la clave `anon` / `publishable`
   en `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_WHATSAPP=573001234567
   ```
   Reinicia `npm run dev` después de cambiar `.env.local`.

> Nunca pongas la clave `service_role` / `secret` en este proyecto.

## 3. Usar el panel

1. Entra a `/admin`, crea un proyecto.
2. *Editor 360*: **+ Agregar foto 360** (JPG equirectangular 2:1, por ejemplo la que sale de Hugin).
3. **Dibujar lote nuevo** → clic en cada esquina → **Terminar** → llena número, estado, área y precio.
4. *Lotes*: cambios rápidos de estado y precio (sirve desde el celular).
5. *Ajustes*: enlace, WhatsApp del proyecto y **Publicado**.

Todo se guarda solo (mira el indicador "✔ Guardado" arriba).

## 4. Publicar en internet

Sube la carpeta a un repositorio de GitHub y conéctalo a Vercel (o Netlify / Cloudflare Pages).
En el proveedor agrega las mismas variables de `.env.local`.

> El plan gratis de Vercel (Hobby) es para uso no comercial; para clientes, usa Vercel Pro o
> Netlify / Cloudflare Pages.

## Estructura

```
src/app/page.tsx                    Landing
src/app/tour/[slug]/page.tsx        Tour público
src/app/admin/...                   Login, proyectos y editor
src/components/pano/engine.ts       Motor del visor 360 (lotes, números, enlaces)
src/components/admin/ProjectEditor  Editor de proyecto
src/proxy.ts                        Protege /admin (sesión de Supabase)
supabase/migrations/                Tablas, permisos y almacenamiento
```
