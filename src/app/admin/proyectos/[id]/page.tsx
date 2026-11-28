import { ProjectEditor } from "@/components/admin/ProjectEditor";

export default async function EditProjectPage({ params }: PageProps<"/admin/proyectos/[id]">) {
  const { id } = await params;
  return <ProjectEditor id={id} />;
}
