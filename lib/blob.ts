/**
 * Which Vercel Blob store the site uses. Server only.
 *
 * Two stores are connected to the project:
 *  - the original public store (BLOB_READ_WRITE_TOKEN);
 *  - the private store in Mumbai (PRIVATE_BLOB_READ_WRITE_TOKEN), where nothing can be opened by
 *    its address alone: every read goes through our own server with this token.
 * The site uses the private store once NEXT_PUBLIC_BLOB_ACCESS is "private" (that flag also tells the
 * browser to upload privately), and the public one until then.
 */
export const privateBlob = () => process.env.NEXT_PUBLIC_BLOB_ACCESS === "private" && !!process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;

export const blobToken = (): string | undefined =>
  privateBlob() ? process.env.PRIVATE_BLOB_READ_WRITE_TOKEN : process.env.BLOB_READ_WRITE_TOKEN || undefined;

export const blobOn = () => !!blobToken();
