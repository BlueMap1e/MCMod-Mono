declare module "*.css" {
  const content: string;
  export default content;
}

declare const cloneInto: (<T>(obj: T, targetScope: object) => T) | undefined;
declare const exportFunction:
  | (<T extends (...args: never[]) => unknown>(
      fn: T,
      targetScope: object,
      options?: { defineAs?: string },
    ) => T)
  | undefined;
