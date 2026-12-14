export function query(page, size, request) {
  const offset = (page - 1) * size;
  const attempts = 3;
  for (let i = 0; i < attempts; i++) {
    try { return request(offset, size); }
    catch (error) { if (i === attempts - 1) throw error; }
  }
}
