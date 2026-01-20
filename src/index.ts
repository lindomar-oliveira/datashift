import type { DatashiftOptions, InferShape, ShapeMap } from '~/types';

const WILDCARD_PATTERN = '[*]';
const ARRAY_INDEX_REGEX = /(.+)\[(\d+)\]$/;

export class Datashift<TInput extends object, TMapping extends ShapeMap<TInput>> {
  constructor(
    private readonly mapping: TMapping,
    private readonly options: DatashiftOptions = { passthrough: false }
  ) {}

  async shift(input: TInput): Promise<InferShape<TInput, TMapping>> {
    const output: Record<string, unknown> = this.options.passthrough ? { ...input } : {};

    for (const [key, field] of Object.entries(this.mapping)) {
      if (field === false) {
        delete output[key];
        continue;
      }

      if (field === true) {
        output[key] = input[key as keyof TInput];
        continue;
      }

      if (typeof field === 'string') {
        output[key] = this.resolvePathValue(input, field);
        continue;
      }

      if (typeof field === 'object' && field !== null) {
        const path = field.from || key;
        let value = this.resolvePathValue(input, path);

        if (field.transform) {
          try {
            value = await field.transform(value, input);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Error in transform for key="${key}", path="${path}": ${message}`, {
              cause: error
            });
          }
        }

        output[key] = value ?? field.defaultValue;
      }
    }

    return output as InferShape<TInput, TMapping>;
  }

  private resolvePathValue(obj: any, path: string): any {
    if (obj === null || obj === undefined) return undefined;

    const pathSegments = path.split('.');
    let current = obj;

    for (let i = 0; i < pathSegments.length; i++) {
      const part = pathSegments[i];

      if (part.endsWith(WILDCARD_PATTERN)) {
        const key = part.slice(0, -WILDCARD_PATTERN.length);
        const list = current[key];
        if (!Array.isArray(list)) return undefined;

        const subPath = pathSegments.slice(i + 1).join('.');
        return subPath ? list.map((item) => this.resolvePathValue(item, subPath)) : list;
      }

      const match = part.match(ARRAY_INDEX_REGEX);
      if (match) {
        const [, key, index] = match;
        current = current[key]?.[Number(index)];
      } else {
        current = current[part];
      }

      if (current === undefined) return undefined;
    }

    return current;
  }
}

export function defineShape<TInput extends object>() {
  return <TMapping extends ShapeMap<TInput>>(mapping: TMapping, options?: DatashiftOptions) => {
    return new Datashift<TInput, TMapping>(mapping, options);
  };
}
