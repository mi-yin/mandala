export type ProfilePreferenceKey =
  | 'calm'
  | 'focus'
  | 'release'
  | 'bloom';

export type DefaultPatternDifficulty =
  | 'all'
  | 'easy'
  | 'medium'
  | 'hard';

export type DefaultArtworkPrivacy =
  | 'private'
  | 'shareable';


export type UserProfile = {
  displayName: string;
  bio: string;
  preferences: ProfilePreferenceKey[];

  /**
   * 新一轮进入“自己选图案”时，
   * 默认打开的图案难度。
   */
  defaultPatternDifficulty:
    DefaultPatternDifficulty;

  /**
   * 新一轮推荐 / 自选图案首次打开时，
   * 使用的曼陀罗线稿颜色。
   *
   * 注意：
   * 这不是 PencilKit 的画笔颜色。
   */
  defaultDraftColor: string;

  /**
   * 新作品默认隐私。
   *
   * private：
   * 默认仅自己保存。
   *
   * shareable：
   * 允许用户之后主动分享，
   * 但不会自动上传或公开。
   */
  defaultArtworkPrivacy:
    DefaultArtworkPrivacy;
};

export const DEFAULT_USER_PROFILE:
  UserProfile = {
    displayName: '花间行者',

    bio:
      '愿你在创作中遇见更好的自己',

    preferences: [
      'calm',
      'focus',
      'release',
      'bloom',
    ],

    defaultPatternDifficulty:
      'all',

    defaultDraftColor:
      '#263238',

    defaultArtworkPrivacy:
      'private',
  };
