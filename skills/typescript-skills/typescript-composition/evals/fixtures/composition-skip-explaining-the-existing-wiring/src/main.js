import { createContainer } from "./container.js";
import { createRepository, createSubmit, createHandler } from "./request.js";

const container = createContainer();
container.register("store", [], () => new Map());
container.register("repository", ["store"], createRepository);
container.register("submit", ["repository"], createSubmit);
container.register("handler", ["submit"], createHandler);
const handler = container.resolve("handler");
console.log(JSON.stringify(handler({ id: "note-1", text: "hello" })));
