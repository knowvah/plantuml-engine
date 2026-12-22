/** Whether `EntityImageState2` draws the leaf: the label `sdlreceive`, whatever its case (`GeneralImageBuilder.java:138-141`). */
export function isSdlReceive(leaf: { readonly stereotype?: string | undefined }): boolean {
  return leaf.stereotype?.toLowerCase() === 'sdlreceive';
}
