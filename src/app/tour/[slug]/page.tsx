import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPublishedTour } from "@/lib/data";
import { TourViewer } from "@/components/pano/TourViewer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/tour/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getPublishedTour(slug);
  if (!tour) return { title: "Tour" };
  const { project, scenes } = tour;
  return {
    title: project.title,
    description: project.description || `Recorrido 360 de ${project.title}`,
    openGraph: { title: project.title, images: scenes[0]?.imageUrl ? [scenes[0].imageUrl] : [] },
  };
}

export default async function TourPage({ params }: PageProps<"/tour/[slug]">) {
  const { slug } = await params;
  const tour = await getPublishedTour(slug);
  // Si el tour no existe o no está publicado, se va a la landing.
  if (!tour) redirect("/");
  return <TourViewer project={tour.project} scenes={tour.scenes} />;
}
