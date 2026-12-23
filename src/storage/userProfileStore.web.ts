import {
  DEFAULT_USER_PROFILE,
  type ProfilePreferenceKey,
  type UserProfile,
} from '../types/userProfile';


const STORAGE_KEY =
  'mandala.user-profile.web.v1';


const validPreferences:
  ProfilePreferenceKey[] = [
    'calm',
    'focus',
    'release',
    'bloom',
  ];


function cloneDefaultProfile():
  UserProfile {
  return {
    ...DEFAULT_USER_PROFILE,

    preferences: [
      ...DEFAULT_USER_PROFILE.preferences,
    ],
  };
}


function isPreferenceKey(
  value: unknown,
): value is ProfilePreferenceKey {
  return (
    typeof value === 'string' &&
    validPreferences.includes(
      value as ProfilePreferenceKey,
    )
  );
}


function normalizeProfile(
  value: unknown,
): UserProfile {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return cloneDefaultProfile();
  }

  const raw = value as Partial<UserProfile>;

  const displayName =
    typeof raw.displayName === 'string'
      ? raw.displayName
          .trim()
          .slice(0, 16)
      : '';

  const bio =
    typeof raw.bio === 'string'
      ? raw.bio
          .trim()
          .slice(0, 60)
      : DEFAULT_USER_PROFILE.bio;

  const preferences =
    Array.isArray(raw.preferences)
      ? Array.from(
          new Set(
            raw.preferences.filter(
              isPreferenceKey,
            ),
          ),
        )
      : [
          ...DEFAULT_USER_PROFILE.preferences,
        ];


  const defaultPatternDifficulty =
    raw.defaultPatternDifficulty ===
      'all' ||
    raw.defaultPatternDifficulty ===
      'easy' ||
    raw.defaultPatternDifficulty ===
      'medium' ||
    raw.defaultPatternDifficulty ===
      'hard'
      ? raw.defaultPatternDifficulty
      : DEFAULT_USER_PROFILE
          .defaultPatternDifficulty;

  const defaultDraftColor =
    typeof raw.defaultDraftColor ===
      'string' &&
    /^#[0-9A-Fa-f]{6}$/.test(
      raw.defaultDraftColor,
    )
      ? raw.defaultDraftColor
          .toUpperCase()
      : DEFAULT_USER_PROFILE
          .defaultDraftColor;


  const defaultArtworkPrivacy =
    raw.defaultArtworkPrivacy ===
      'private' ||
    raw.defaultArtworkPrivacy ===
      'shareable'
      ? raw.defaultArtworkPrivacy
      : DEFAULT_USER_PROFILE
          .defaultArtworkPrivacy;

  return {
    displayName:
      displayName ||
      DEFAULT_USER_PROFILE.displayName,

    bio,

    preferences,

    defaultPatternDifficulty,

    defaultDraftColor,

    defaultArtworkPrivacy,
  };
}


function getStorage() {
  if (
    typeof window === 'undefined' ||
    !window.localStorage
  ) {
    return null;
  }

  return window.localStorage;
}


export async function readUserProfile():
  Promise<UserProfile> {
  try {
    const raw =
      getStorage()?.getItem(
        STORAGE_KEY,
      );

    if (!raw) {
      return cloneDefaultProfile();
    }

    return normalizeProfile(
      JSON.parse(raw),
    );
  } catch {
    return cloneDefaultProfile();
  }
}


export async function writeUserProfile(
  profile: UserProfile,
): Promise<UserProfile> {
  const normalized =
    normalizeProfile(profile);

  try {
    getStorage()?.setItem(
      STORAGE_KEY,
      JSON.stringify(normalized),
    );
  } catch {
    // Web 本地存储失败不阻止当前界面使用。
  }

  return normalized;
}
