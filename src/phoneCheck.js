// Catches obviously made-up Indian mobile numbers. This is not verification: only an SMS code proves a
// number is the person's own. It stops the lazy fakes people type to get past the step.
const UP = "01234567890123456789";
const DOWN = "98765432109876543210";

export function fakeIndianMobile(tenDigits) {
  const d = String(tenDigits);
  if (!/^\d{10}$/.test(d)) return false;
  if (new Set(d).size <= 2) return true; // 9999999999, 9999944444, 9898989898
  if (/(\d)\1{5}/.test(d)) return true; // six or more of the same digit in a row: 9888888881
  if (UP.includes(d) || DOWN.includes(d)) return true; // 1234567890, 9876543210
  if (/^(\d{2})\1{4}$/.test(d) || /^(\d{5})\1$/.test(d)) return true; // 9898989898, 9876598765
  return false;
}
