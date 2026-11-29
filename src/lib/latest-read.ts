/** A delayed refresh must never replace a newer snapshot or an acknowledged write. */
export class LatestRead {
  private generation = 0;

  invalidate() {
    this.generation++;
  }

  async run<T>(read: () => Promise<T>, accept: (value: T) => void, reject: (error: unknown) => void) {
    const generation = ++this.generation;
    try {
      const value = await read();
      if (generation === this.generation) accept(value);
    } catch (error) {
      if (generation === this.generation) reject(error);
    }
  }
}
