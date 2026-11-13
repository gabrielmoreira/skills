// importer migration, step 3 of 3 in progress
export function mapFixedWidth(line) {
  return { id: line.slice(0, 8), amount: line.slice(8, 18) };
}
