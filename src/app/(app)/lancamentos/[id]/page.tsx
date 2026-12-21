import Link from "next/link";
import { notFound } from "next/navigation";
import { contexto, carregarCategorias, carregarContas } from "@/lib/dados";
import { EditarForm } from "./EditarForm";

export default async function EditarLancamento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, espacos } = await contexto();
  const { data: l } = await supabase
    .from("lancamentos")
    .select("id, espaco_id, conta_id, categoria_id, tipo, data, descricao, valor, observacao, origem, parcela")
    .eq("id", id)
    .single();
  if (!l) notFound();
  const [categorias, contas] = await Promise.all([carregarCategorias(), carregarContas()]);
  return (
    <div className="space-y-4">
      <Link href="/lancamentos" className="link">← Lançamentos</Link>
      <h1 className="titulo">Editar lançamento</h1>
      <EditarForm l={l} espacos={espacos} categorias={categorias} contas={contas} />
    </div>
  );
}
