import {
  File,
  Paths,
} from 'expo-file-system';

import * as Sharing from 'expo-sharing';


export type ShareArtworkResult =
  | 'shared'
  | 'downloaded'
  | 'cancelled';


type ShareArtworkPreviewInput = {
  base64: string;
  artworkId: string;
  title: string;
};


type ParsedImage = {
  payload: string;
  mimeType:
    | 'image/png'
    | 'image/jpeg';
  extension:
    | 'png'
    | 'jpg';
};


function parseImageBase64(
  input: string,
): ParsedImage {
  const trimmed =
    input.trim();

  const dataUriMatch =
    trimmed.match(
      /^data:(image\/(?:png|jpeg|jpg));base64,([\s\S]+)$/i,
    );

  if (dataUriMatch) {
    const rawMime =
      dataUriMatch[1]
        .toLowerCase();

    const mimeType =
      rawMime === 'image/png'
        ? 'image/png'
        : 'image/jpeg';

    return {
      payload:
        dataUriMatch[2]
          .replace(
            /\s/g,
            '',
          ),

      mimeType,

      extension:
        mimeType ===
        'image/png'
          ? 'png'
          : 'jpg',
    };
  }

  const payload =
    trimmed.replace(
      /\s/g,
      '',
    );

  const isJpeg =
    payload.startsWith(
      '/9j/',
    );

  return {
    payload,

    mimeType:
      isJpeg
        ? 'image/jpeg'
        : 'image/png',

    extension:
      isJpeg
        ? 'jpg'
        : 'png',
  };
}


function base64ToBytes(
  payload: string,
) {
  const binary =
    globalThis.atob(
      payload,
    );

  const bytes =
    new Uint8Array(
      binary.length,
    );

  for (
    let index = 0;
    index < binary.length;
    index += 1
  ) {
    bytes[index] =
      binary.charCodeAt(
        index,
      );
  }

  return bytes;
}


function getSafeArtworkId(
  artworkId: string,
) {
  return (
    artworkId
      .replace(
        /[^a-zA-Z0-9_-]/g,
        '-',
      )
      .slice(
        0,
        80,
      ) ||
    'artwork'
  );
}


export async function shareArtworkPreview({
  base64,
  artworkId,
  title,
}: ShareArtworkPreviewInput):
  Promise<ShareArtworkResult> {
  const available =
    await Sharing
      .isAvailableAsync();

  if (!available) {
    throw new Error(
      'SHARING_UNAVAILABLE',
    );
  }

  const parsed =
    parseImageBase64(
      base64,
    );

  const filename =
    `mandala-${getSafeArtworkId(
      artworkId,
    )}.${parsed.extension}`;

  const outputFile =
    new File(
      Paths.cache,
      filename,
    );

  if (
    outputFile.exists
  ) {
    outputFile.delete();
  }

  outputFile.create({
    intermediates: true,
    overwrite: true,
  });

  outputFile.write(
    base64ToBytes(
      parsed.payload,
    ),
  );

  await Sharing.shareAsync(
    outputFile.uri,
    {
      dialogTitle:
        `分享${title}`,

      mimeType:
        parsed.mimeType,

      UTI:
        parsed.mimeType ===
        'image/png'
          ? 'public.png'
          : 'public.jpeg',
    },
  );

  return 'shared';
}
