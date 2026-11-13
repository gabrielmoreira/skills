export function createRepository(store) {
  return { save(note) { store.set(note.id, note); return note; } };
}

export function createSubmit(repository) {
  return (note) => repository.save(note);
}

export function createHandler(submit) {
  return (body) => ({ status: 201, body: submit(body) });
}
