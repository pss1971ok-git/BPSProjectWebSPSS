import { ActivityWorkspace } from "@/components/activity-workspace";

export const instant = false;

export default async function ActivityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActivityWorkspace id={id} />;
}
