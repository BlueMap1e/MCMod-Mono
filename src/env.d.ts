declare module "*.css" {
  const content: string;
  export default content;
}

declare module "mono:build-info" {
  export const BUILD_TIME: string;
  export const BUILD_MODE: "dev" | "prod";
}
