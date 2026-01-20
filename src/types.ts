export type DatashiftOptions = {
  passthrough?: boolean;
};

export type Path<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends ReadonlyArray<infer U>
        ?
            | K
            | `${K}[*]`
            | `${K}[${number}]`
            | (U extends object ? `${K}[*].${Path<U>}` | `${K}[${number}].${Path<U>}` : never)
        : T[K] extends object
          ? K | `${K}.${Path<T[K]>}`
          : K;
    }[keyof T & string]
  : string;

export type FieldMap<TInput> = {
  from?: Path<TInput>;
  transform?: (value: any, context: TInput) => any | Promise<any>;
  defaultValue?: any;
};

export type ShapeMap<TInput> = Record<string, boolean | Path<TInput> | FieldMap<TInput>>;

export type PathValue<T, P> = P extends `${infer Key}[*].${infer Rest}`
  ? Key extends keyof T
    ? T[Key] extends Array<infer U>
      ? PathValue<U, Rest>[]
      : any
    : any
  : P extends `${infer Key}[${number}].${infer Rest}`
    ? Key extends keyof T
      ? T[Key] extends Array<infer U>
        ? PathValue<U, Rest>
        : any
      : any
    : P extends `${infer Key}[${number}]`
      ? Key extends keyof T
        ? T[Key] extends Array<infer U>
          ? U
          : any
        : any
      : P extends `${infer Key}[*]`
        ? Key extends keyof T
          ? T[Key]
          : any
        : P extends `${infer Key}.${infer Rest}`
          ? Key extends keyof T
            ? PathValue<T[Key], Rest>
            : any
          : P extends keyof T
            ? T[P]
            : any;

export type InferShape<TInput, S> = {
  [K in keyof S as S[K] extends false ? never : K]: S[K] extends true
    ? K extends keyof TInput
      ? TInput[K]
      : any
    : S[K] extends string
      ? PathValue<TInput, S[K]>
      : S[K] extends { transform: (...args: any[]) => infer R }
        ? Awaited<R>
        : S[K] extends { from: infer P; defaultValue: infer D }
          ? P extends string
            ? PathValue<TInput, P> | D
            : any
          : S[K] extends { from: infer P }
            ? P extends string
              ? PathValue<TInput, P>
              : any
            : S[K] extends { defaultValue: infer D }
              ? D
              : any;
};
