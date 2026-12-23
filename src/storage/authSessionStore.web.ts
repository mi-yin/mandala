export type AuthSession = {
  version: 1;
  mode: 'guest';
  startedAt: number;
};


const STORAGE_KEY =
  'mandala.auth-session.web.v1';


function getStorage() {
  if (
    typeof window ===
      'undefined' ||
    !window.localStorage
  ) {
    return null;
  }

  return window.localStorage;
}


function normalizeAuthSession(
  value: unknown,
): AuthSession | null {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return null;
  }

  const session =
    value as Partial<AuthSession>;

  if (
    session.mode !== 'guest'
  ) {
    return null;
  }

  return {
    version: 1,

    mode: 'guest',

    startedAt:
      typeof session.startedAt ===
      'number'
        ? session.startedAt
        : Date.now(),
  };
}


export async function readAuthSession():
  Promise<AuthSession | null> {
  try {
    const raw =
      getStorage()?.getItem(
        STORAGE_KEY,
      );

    if (!raw) {
      return null;
    }

    return normalizeAuthSession(
      JSON.parse(raw),
    );
  } catch {
    return null;
  }
}


export async function writeGuestAuthSession():
  Promise<AuthSession> {
  const session: AuthSession = {
    version: 1,
    mode: 'guest',
    startedAt: Date.now(),
  };

  try {
    getStorage()?.setItem(
      STORAGE_KEY,
      JSON.stringify(session),
    );
  } catch {
    /*
     * Web localStorage 不可用时，
     * 仍允许本次游客会话继续。
     */
  }

  return session;
}


export async function clearAuthSession() {
  try {
    getStorage()?.removeItem(
      STORAGE_KEY,
    );
  } catch {
    // 清理失败不阻止退出 UI。
  }
}
