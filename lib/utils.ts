/**
 * Utilitários gerais do projeto
 */

/**
 * Combina classes CSS/Tailwind
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Formata tempo em minutos:segundos
 */
export function formatarTempo(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const segs = Math.floor(segundos % 60);
  return `${minutos.toString().padStart(2, "0")}:${segs.toString().padStart(2, "0")}`;
}

/**
 * Aguarda um tempo em milissegundos
 */
export function aguardar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
