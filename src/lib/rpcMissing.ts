/**
 * هل الخطأ معناه إن الدالة مش موجودة في قاعدة البيانات (لسه الـ migration ماتطبقتش)؟
 * PostgREST بيرجع PGRST202، وPostgres نفسه 42883.
 */
export function isMissingFunction(e: { code?: string; message?: string } | null | undefined): boolean {
  if (!e) return false;
  if (e.code === 'PGRST202' || e.code === '42883') return true;
  return /could not find the function/i.test(e.message ?? '');
}
