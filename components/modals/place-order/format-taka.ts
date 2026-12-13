/** "৳1,000": the taka sign with English digits (Bangla digits are hard to read at small sizes; see CLAUDE.md). */
export const formatTaka = (amount: string | number) => {
  const value = Number(amount);
  // A discount line (e.g. an admin price adjustment) reads "-৳500", not "৳-500".
  return `${value < 0 ? '-' : ''}৳${Math.abs(value).toLocaleString('en-GB')}`;
};
