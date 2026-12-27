const read = (k: string): string => { try { return localStorage.getItem(`omnibus.${k}`) ?? ''; } catch { return ''; } };
const write = (k: string, v: string) => { try { localStorage.setItem(`omnibus.${k}`, v); } catch { /* tryb prywatny */ } };

export const getName = () => read('nick');
export const setName = (n: string) => write('nick', n);
export const getBest = (): number => Number(read('rekord')) || 0;
/** Zwraca true, gdy padł nowy rekord. */
export const saveBest = (n: number): boolean => { if (n <= getBest()) return false; write('rekord', String(n)); return true; };
