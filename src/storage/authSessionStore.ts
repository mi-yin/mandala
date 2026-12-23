import {
  File,
  Paths,
} from 'expo-file-system';


export type AuthSession = {
  version: 1;
  mode: 'guest';
  startedAt: number;
};


const authSessionFile =
  new File(
    Paths.document,
    'mandala-auth-session.json',
  );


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
  if (
    !authSessionFile.exists
  ) {
    return null;
  }

  try {
    const raw =
      await authSessionFile.text();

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
    if (
      !authSessionFile.exists
    ) {
      authSessionFile.create({
        intermediates: true,
        overwrite: true,
      });
    }

    authSessionFile.write(
      JSON.stringify(session),
      {
        encoding: 'utf8',
      },
    );
  } catch {
    /*
     * 本地持久化失败不能阻止
     * 用户继续当前游客会话。
     */
  }

  return session;
}


export async function clearAuthSession() {
  try {
    if (
      authSessionFile.exists
    ) {
      authSessionFile.delete();
    }
  } catch {
    /*
     * 清理失败不影响当前 UI
     * 返回登录页。
     */
  }
}
