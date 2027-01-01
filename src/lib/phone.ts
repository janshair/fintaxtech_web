// The enquiry script accepts exactly the same numbers. See validPhone_() in Code.gs.
export function validWhatsAppNumber(value: string): boolean {
  const raw = value.trim();
  if (raw.length > 32 || !/^[+0-9 ()-]+$/.test(raw)) return false;
  if ((raw.match(/\(/g)?.length ?? 0) !== (raw.match(/\)/g)?.length ?? 0)) return false;
  const number = raw.replace(/[ ()-]/g, '').replace(/^00/, '+');
  if (number.startsWith('+44')) return /^\+44[1-9]\d{9}$/.test(number);
  if (number.startsWith('+')) return /^\+[1-9]\d{7,14}$/.test(number);
  return /^0[1-9]\d{9}$/.test(number);
}
