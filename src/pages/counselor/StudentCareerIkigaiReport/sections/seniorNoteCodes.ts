// Class 11 / 12 keeps two groups of counsellor notes under the E codes (see Step3SectionC):
// current stream alignment (E in the client's chart) and graduation (F there). The report
// shows them on different pages.
export const SENIOR_STREAM_NOTE_CODES = ['E1', 'E2', 'E3', 'E7', 'E8'];
export const SENIOR_GRADUATION_NOTE_CODES = ['E4', 'E5', 'E6', 'E9', 'E10'];

export const pickNotes = (notes: Record<string, string>, codes: string[]): Record<string, string> =>
  Object.fromEntries(Object.entries(notes).filter(([code]) => codes.includes(code)));
