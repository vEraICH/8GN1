/* Where the scale of a line starts and ends, for every chart that draws one. */

/** How much of what they span a line's scale has above and below its numbers. */
const ROOM = 0.05;

/** The numbers and a little room: a line shows change, so its scale fits what is drawn. */
export function fittedTo(numbers: number[]): [number, number] {
  if (numbers.length === 0) return [0, 1];
  const low = numbers.reduce((least, value) => Math.min(least, value));
  const high = numbers.reduce((most, value) => Math.max(most, value));
  // Numbers that are all the same have no span: the room is taken from their size. All zero have neither.
  const room = (high - low || Math.abs(low)) * ROOM;
  if (room === 0) return [0, 1];
  // The room never takes the scale past zero: there is nothing below zero where no number is.
  return [low >= 0 ? Math.max(0, low - room) : low - room, high <= 0 ? Math.min(0, high + room) : high + room];
}
