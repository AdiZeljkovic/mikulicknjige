import { getPostavke } from '@/lib/postavke';
import PostavkeForm from './PostavkeForm';

export const dynamic = 'force-dynamic';

export default async function AdminPostavkePage() {
  const postavke = await getPostavke();
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold text-graphite mb-2">Postavke prodaje</h1>
      <p className="text-sm text-gray-500 mb-8">Web prodaja i cijene dostave. Izmjene se na stranici vide odmah.</p>
      <PostavkeForm postavke={postavke} />
    </div>
  );
}
