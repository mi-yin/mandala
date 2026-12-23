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
  const parsed =
    parseImageBase64(
      base64,
    );

  const dataUri =
    `data:${parsed.mimeType};base64,${parsed.payload}`;

  const filename =
    `mandala-${getSafeArtworkId(
      artworkId,
    )}.${parsed.extension}`;

  /*
   * 如果当前浏览器支持
   * Web Share API + 文件分享，
   * 优先弹系统分享菜单。
   */
  try {
    const response =
      await fetch(
        dataUri,
      );

    const blob =
      await response.blob();

    const file =
      new File(
        [blob],
        filename,
        {
          type:
            parsed.mimeType,
        },
      );

    if (
      typeof navigator
        .share ===
        'function' &&
      typeof navigator
        .canShare ===
        'function' &&
      navigator.canShare({
        files: [file],
      })
    ) {
      try {
        await navigator.share({
          title,
          text:
            '我的曼陀罗作品',
          files: [file],
        });

        return 'shared';
      } catch (error) {
        if (
          (
            error as {
              name?: string;
            }
          )?.name ===
          'AbortError'
        ) {
          return 'cancelled';
        }

        /*
         * 系统分享失败时，
         * 继续尝试下载。
         */
      }
    }
  } catch {
    /*
     * Blob 构建失败时，
     * 仍然尝试 data URI 下载。
     */
  }

  if (
    typeof document ===
    'undefined'
  ) {
    throw new Error(
      'WEB_DOWNLOAD_UNAVAILABLE',
    );
  }

  const anchor =
    document.createElement(
      'a',
    );

  anchor.href =
    dataUri;

  anchor.download =
    filename;

  anchor.style.display =
    'none';

  document.body.appendChild(
    anchor,
  );

  anchor.click();

  anchor.remove();

  return 'downloaded';
}
