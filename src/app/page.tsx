import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublishedTours } from "@/lib/data";
import { WhatsIcon } from "@/components/pano/LotCard";
import { HeroArt } from "@/components/landing/HeroArt";

export const dynamic = "force-dynamic";

const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP ?? "").replace(/\D/g, "");
const INSTAGRAM = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "";
const waLink = (text: string) => (WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : "#contacto");

const services = [
  {
    title: "Fotografía y video aéreo",
    text: "Tomas con dron de terrenos, fincas, construcciones y eventos, listas para redes y publicidad.",
    icon: (
      <path d="M4 7h4M16 7h4M6 7v2a6 6 0 0 0 12 0V7M12 15v3M9 21h6M3 4l3 3M21 4l-3 3" />
    ),
  },
  {
    title: "Tours 360 de lotes",
    text: "Una foto 360 desde el aire con cada lote dibujado, su número, estado, área y precio. Se comparte con un enlace.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </>
    ),
  },
  {
    title: "Contenido para vender",
    text: "Videos cortos que muestran el lugar y la necesidad que resuelve, pensados para que el cliente escriba.",
    icon: <path d="M4 5h16v11H4zM8 20h8M12 16v4M10 8.5v4l3.5-2z" />,
  },
];

const steps = [
  ["Volamos", "Tomamos las fotos y videos con dron sobre el terreno."],
  ["Armamos la 360", "Unimos las fotos en una vista completa desde el aire."],
  ["Marcamos los lotes", "Dibujamos cada lote con su estado, área y precio."],
  ["Compartes un enlace", "Tus clientes recorren el proyecto y te escriben por WhatsApp."],
];

export default async function Home() {
  const tours = await getPublishedTours();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Navegación */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#05070d]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-500/15 ring-1 ring-sky-400/30">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12l10-7 10 7M5 10v9h14v-9" /></svg>
            </span>
            <span className="text-sm font-bold uppercase tracking-[0.25em] text-white">Eje Aéreo</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <a href="#servicios" className="hover:text-white">Servicios</a>
            <a href="#tours" className="hover:text-white">Tours 360</a>
            <a href="#como" className="hover:text-white">Cómo funciona</a>
            <a href="#contacto" className="hover:text-white">Contacto</a>
          </nav>
          <a
            href={waLink("Hola Eje Aéreo, quiero cotizar un trabajo.")}
            target={WHATSAPP ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-100"
          >
            Cotizar
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Portada */}
        <section className="relative overflow-hidden">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> Dron · Tours 360 · Contenido
              </p>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Muestra tu proyecto desde el aire y vende tus lotes más rápido
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-400">
                Tomas aéreas y recorridos 360 interactivos donde tus clientes ven cada lote, su precio y si está disponible, desde el celular.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#tours" className="rounded-full bg-sky-500 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-400">
                  Ver tours 360
                </a>
                <a
                  href={waLink("Hola Eje Aéreo, quiero información.")}
                  target={WHATSAPP ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white hover:bg-white/5"
                >
                  <WhatsIcon size={16} /> Escríbenos
                </a>
              </div>
            </div>
            <HeroArt />
          </div>
        </section>

        {/* Servicios */}
        <section id="servicios" className="border-t border-white/5 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionTitle kicker="Servicios" title="Lo que hacemos" />
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {services.map((s) => (
                <div key={s.title} className="rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition hover:border-sky-400/30 hover:bg-white/[0.05]">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-sky-500/10 ring-1 ring-sky-400/20">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tours publicados */}
        <section id="tours" className="border-t border-white/5 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionTitle kicker="Tours 360" title="Proyectos para recorrer" />
            {tours.length ? (
              <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {tours.map((t) => (
                  <Link
                    key={t.project.id}
                    href={`/tour/${t.project.slug}`}
                    className="group overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] transition hover:border-sky-400/40"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
                      {t.cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.cover}
                          alt={t.project.title}
                          loading="lazy"
                          className="h-full w-full scale-[1.6] object-cover object-[50%_70%] transition duration-700 group-hover:scale-[1.7]"
                        />
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">360°</span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-semibold text-white">{t.project.title}</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {t.total ? `${t.available} de ${t.total} lotes disponibles` : "Recorrido 360"}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-400 group-hover:gap-2 transition-all">
                        Recorrer <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-12 rounded-2xl border border-dashed border-white/10 p-12 text-center text-slate-400">
                Muy pronto publicaremos aquí los primeros recorridos.
              </div>
            )}
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como" className="border-t border-white/5 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionTitle kicker="Proceso" title="Cómo funciona" />
            <ol className="mt-12 grid gap-5 md:grid-cols-4">
              {steps.map(([t, d], i) => (
                <li key={t} className="rounded-2xl border border-white/8 p-6">
                  <span className="font-mono text-sm text-sky-400">0{i + 1}</span>
                  <h3 className="mt-3 font-semibold text-white">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" className="border-t border-white/5 py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">¿Tienes un proyecto para mostrar?</h2>
            <p className="mx-auto mt-4 max-w-xl text-slate-400">
              Cuéntanos dónde queda y qué quieres vender. Te respondemos por WhatsApp con una propuesta.
            </p>
            <a
              href={waLink("Hola Eje Aéreo, tengo un proyecto y quiero una cotización.")}
              target={WHATSAPP ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#25d366] px-7 py-3.5 font-semibold text-white hover:brightness-95"
            >
              <WhatsIcon /> Escribir por WhatsApp
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} Eje Aéreo</span>
          <div className="flex gap-5">
            {INSTAGRAM && (
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="hover:text-white">Redes</a>
            )}
            <a href="#contacto" className="hover:text-white">Contacto</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">{kicker}</p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
    </div>
  );
}
