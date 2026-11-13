export function createContainer() {
  const registrations = new Map();
  return {
    register(name, dependencies, build) {
      registrations.set(name, { dependencies, build, instance: undefined });
    },
    resolve(name) {
      const entry = registrations.get(name);
      if (!entry) throw new Error(`No registration for ${name}`);
      entry.instance ??= entry.build(...entry.dependencies.map((key) => this.resolve(key)));
      return entry.instance;
    },
  };
}
