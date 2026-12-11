function tagged<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  if (context.kind !== 'method') return target;
  return function (this: This, ...args: Args): Return {
    return target.call(this, ...args);
  };
}

export class Counter {
  #count = 0;

  @tagged
  increment(): number {
    this.#count += 1;
    return this.#count;
  }
}

export class TempValue {
  value: string | null = 'open';

  [Symbol.dispose](): void {
    this.value = null;
  }
}
