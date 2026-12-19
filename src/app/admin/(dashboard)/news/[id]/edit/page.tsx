import NewsEditorPage from '@/components/admin/NewsEditorPage';

export default async function AdminNewsEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <NewsEditorPage mode="edit" articleId={id} />;
}
