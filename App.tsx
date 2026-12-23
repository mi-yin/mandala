import { useEffect, useState } from 'react';
import { ArtworkDetailScreen } from './src/screens/ArtworkDetailScreen';
import { FavoriteArtworksScreen } from './src/screens/FavoriteArtworksScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { DeviceScreen } from './src/screens/DeviceScreen';
import { DataManagementScreen } from './src/screens/DataManagementScreen';
import { PencilKitDrawingScreen } from './src/screens/PencilKitDrawingScreen';
import { GardenScreen } from './src/screens/Garden/GardenScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { MoodEntryScreen } from './src/screens/MoodEntryScreen';
import { PatternRecommendScreen } from './src/screens/PatternRecommendScreen';
import { PaperPhotoCorrectionScreen } from './src/screens/PaperPhotoCorrectionScreen';
import { PostMoodScreen } from './src/screens/PostMoodScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { UploadPaperArtworkScreen } from './src/screens/UploadPaperArtworkScreen';
import { SelectPatternScreen } from './src/screens/SelectPatternScreen';
import { TodayFlowerScreen } from './src/screens/TodayFlowerScreen';
import type { GardenTab } from './src/screens/Garden/gardenUtils';
import type { DrawingDraftPayload } from './src/storage/drawingDraftStore';
import type { PaperImageAsset } from './src/types/paperArtwork';
import {
  deleteSavedArtwork,
  updateSavedArtworkCreationSession,
  updateSavedArtworkPrivacy,
  type SavedArtwork,
} from './src/storage/savedArtworkStore';
import {
  createCreationSession,
  type CreationSelectedPattern,
  type CreationSession,
  type MoodEntryValue,
  type PostMoodEntryValue,
} from './src/types/creationSession';
import { buildMoodRecommendation } from './src/utils/moodRecommendation';
import { buildTodayFlower } from './src/utils/todayFlower';
import { getPatternById, patternCatalog } from './src/data/patternCatalog';
import {
  DEFAULT_USER_PROFILE,
  type UserProfile,
} from './src/types/userProfile';
import {
  readUserProfile,
  writeUserProfile,
} from './src/storage/userProfileStore';
import {
  clearAuthSession,
  readAuthSession,
  writeGuestAuthSession,
} from './src/storage/authSessionStore';

type AppScreen =
  | 'login'
  | 'home'
  | 'device'
  | 'garden'
  | 'artworkDetail'
  | 'profile'
  | 'favorites'
  | 'settings'
  | 'dataManagement'
  | 'mood'
  | 'postMood'
  | 'uploadPaper'
  | 'paperCorrection'
  | 'todayFlower'
  | 'history'
  | 'recommend'
  | 'selectPattern'
  | 'drawing';

type DrawingReturnScreen = 'recommend' | 'selectPattern' | 'history';
type ArtworkDetailReturnScreen =
  | 'garden'
  | 'profile'
  | 'favorites'
  | 'home';

type SettingsReturnScreen =
  | 'profile'
  | 'mood'
  | 'recommend';

const LEGACY_PATTERN_NAME_TO_ID: Record<string, string> = {
  '宁静之海': 'calm-sea',
  '内在之光': 'inner-light',
  '欲望之焰': 'desire-flame',
  '绽放之心': 'blooming-heart',
  '专注之蕴': 'focus-core',
  '平衡之轮': 'balance-wheel',
};

function restorePatternFromDraft(
  draft: DrawingDraftPayload,
): CreationSelectedPattern | null {
  const draftPattern = draft.pattern;

  if (!draftPattern) {
    return null;
  }

  const legacyId =
    LEGACY_PATTERN_NAME_TO_ID[
      draftPattern.name
    ];

  const catalogPattern =
    (draftPattern.id
      ? getPatternById(draftPattern.id)
      : null) ??
    (legacyId
      ? getPatternById(legacyId)
      : null) ??
    patternCatalog.find(
      (pattern) =>
        pattern.name ===
        draftPattern.name,
    ) ??
    null;

  return {
    id:
      catalogPattern?.id ??
      draftPattern.id,

    name:
      catalogPattern?.name ??
      draftPattern.name,

    color:
      draftPattern.color ||
      catalogPattern?.color ||
      '#263238',

    draftColor:
      draftPattern.draftColor,

    difficulty:
      draftPattern.difficulty ??
      catalogPattern?.difficulty,
  };
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('login');
  const [creationSession, setCreationSession] = useState<CreationSession | null>(null);
  const [selectedPattern, setSelectedPattern] = useState<CreationSelectedPattern | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<SavedArtwork | null>(null);
  const [pendingArtwork, setPendingArtwork] = useState<SavedArtwork | null>(null);
  const [paperImage, setPaperImage] = useState<PaperImageAsset | null>(null);
  const [artworkDetailReturnScreen, setArtworkDetailReturnScreen] = useState<ArtworkDetailReturnScreen>('garden');
  const [gardenTab, setGardenTab] = useState<GardenTab>('time');
  const [draftToRestore, setDraftToRestore] = useState<DrawingDraftPayload | null>(null);
  const [drawingReturnScreen, setDrawingReturnScreen] = useState<DrawingReturnScreen>('recommend');

  const [
    settingsReturnScreen,
    setSettingsReturnScreen,
  ] = useState<SettingsReturnScreen>(
    'profile'
  );

  const [authReady, setAuthReady] = useState(false);

  const [userProfile, setUserProfile] =
    useState<UserProfile>(() => ({
      ...DEFAULT_USER_PROFILE,
      preferences: [
        ...DEFAULT_USER_PROFILE.preferences,
      ],
    }));

  const createUserCreationSession =
    () => ({
      ...createCreationSession(),

      artworkPrivacy:
        userProfile.defaultArtworkPrivacy,
    });


useEffect(() => {
  let cancelled = false;

  const loadAuthSession =
    async () => {
      try {
        const session =
          await readAuthSession();

        if (cancelled) {
          return;
        }

        setCurrentScreen(
          session?.mode === 'guest'
            ? 'home'
            : 'login',
        );
      } catch (error) {
        console.error(
          '[auth] readAuthSession failed:',
          error,
        );

        if (!cancelled) {
          setCurrentScreen('login');
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    };

  void loadAuthSession();

  return () => {
    cancelled = true;
  };
}, []);


  useEffect(() => {
    let cancelled = false;

    const loadUserProfile =
      async () => {
        const storedProfile =
          await readUserProfile();

        if (!cancelled) {
          setUserProfile(
            storedProfile,
          );
        }
      };

    void loadUserProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const enterGuestMode =
    async () => {
      await writeGuestAuthSession();

      setCurrentScreen(
        'home',
      );
    };


  const signOutGuest =
    async () => {
      await clearAuthSession();

      /*
       * 只清理当前运行中的页面状态。
       * 不删除任何本地作品、收藏、
       * 草稿或个人资料。
       */
      setCreationSession(null);
      setSelectedPattern(null);
      setSelectedArtwork(null);
      setPendingArtwork(null);
      setPaperImage(null);
      setDraftToRestore(null);

      setGardenTab('time');

      setDrawingReturnScreen(
        'recommend',
      );

      setArtworkDetailReturnScreen(
        'garden',
      );

      setCurrentScreen(
        'login',
      );
    };


  const beginCreation = () => {
    setCreationSession(createUserCreationSession());
    setSelectedPattern(null);
    setPendingArtwork(null);
    setPaperImage(null);
    setDraftToRestore(null);
    setDrawingReturnScreen('recommend');
    setCurrentScreen('mood');
  };

  const startPaperUpload = () => {
    const session = createUserCreationSession();
    setCreationSession({
      ...session,
      creationMode: 'paper',
    });
    setSelectedPattern(null);
    setSelectedArtwork(null);
    setPendingArtwork(null);
    setPaperImage(null);
    setDraftToRestore(null);
    setCurrentScreen('uploadPaper');
  };

  const cancelPaperUpload = () => {
    setCreationSession(null);
    setPendingArtwork(null);
    setPaperImage(null);
    setCurrentScreen('home');
  };

  const saveMoodToSession = (mood: MoodEntryValue) => {
    const baseSession = creationSession ?? createUserCreationSession();
    const recommendation = buildMoodRecommendation(mood.text);
    const nextSession: CreationSession = {
      ...baseSession,
      moodBefore: {
        ...mood,
        capturedAt: Date.now(),
        tags: recommendation.moodTags,
      },
      recommendation,
    };

    setCreationSession(nextSession);
    return nextSession;
  };

  const choosePattern = (
    pattern: CreationSelectedPattern,
    source: 'recommend' | 'manual',
    returnScreen: DrawingReturnScreen,
  ) => {
    setSelectedPattern(pattern);
    setDraftToRestore(null);
    setDrawingReturnScreen(returnScreen);
    setCreationSession((current) => ({
      ...(current ?? createUserCreationSession()),
      selectedPattern: pattern,
      selectionSource: source,
      creationMode: 'digital',
    }));
    setCurrentScreen('drawing');
  };

  const completePostMood = async (moodAfter: PostMoodEntryValue) => {
    const capturedAt = Date.now();
    const baseSession = creationSession ?? createUserCreationSession();
    const sessionWithMoodAfter: CreationSession = {
      ...baseSession,
      moodAfter: {
        ...moodAfter,
        capturedAt,
      },
      completedAt: capturedAt,
    };
    const completedSession: CreationSession = {
      ...sessionWithMoodAfter,
      todayFlower: buildTodayFlower(sessionWithMoodAfter, capturedAt),
    };

    let completedArtwork = pendingArtwork;
    if (pendingArtwork) {
      completedArtwork =
        (await updateSavedArtworkCreationSession(pendingArtwork.id, completedSession)) ?? {
          ...pendingArtwork,
          updatedAt: capturedAt,
          creationSession: completedSession,
        };
    }

    setCreationSession(null);
    setSelectedPattern(null);
    setPendingArtwork(null);
    setPaperImage(null);
    setDraftToRestore(null);

    if (completedArtwork) {
      setSelectedArtwork(completedArtwork);
      setArtworkDetailReturnScreen('home');
      setCurrentScreen('todayFlower');
      return;
    }

    setCurrentScreen('home');
  };

  const deleteSelectedArtwork =
    async (
      artworkId: string
    ) => {
      const deleted =
        await deleteSavedArtwork(
          artworkId
        );


      if (!deleted) {
        throw new Error(
          'Artwork not found'
        );
      }


      /*
       * 清理 App 当前指向已删除作品的引用，
       * 避免详情页离开后继续持有旧对象。
       */
      setSelectedArtwork(
        (current) =>
          current?.id === artworkId
            ? null
            : current
      );


      setPendingArtwork(
        (current) =>
          current?.id === artworkId
            ? null
            : current
      );


      /*
       * 返回用户原本进入详情页的位置。
       *
       * Garden / Profile / Favorites
       * 会重新挂载并重新读取本地作品，
       * 因此不会继续显示已删除作品。
       */
      setCurrentScreen(
        artworkDetailReturnScreen
      );
    };


  const updateSelectedArtworkPrivacy =
    async (
      artworkId: string,

      privacy:
        CreationSession[
          'artworkPrivacy'
        ]
    ) => {

      const updated =
        await updateSavedArtworkPrivacy(
          artworkId,
          privacy
        );


      if (!updated) {
        throw new Error(
          'Artwork not found'
        );
      }


      setSelectedArtwork(
        (current) =>
          current?.id ===
            artworkId
            ? updated
            : current
      );


      setPendingArtwork(
        (current) =>
          current?.id ===
            artworkId
            ? updated
            : current
      );
    };


  if (!authReady) {
    return null;
  }


  if (currentScreen === 'home') {
    return (
      <HomeScreen
        onStartCreate={beginCreation}
        onUploadArtwork={startPaperUpload}
        onOpenGarden={() => setCurrentScreen('garden')}
        onOpenDevice={() => setCurrentScreen('device')}
        onOpenProfile={() => setCurrentScreen('profile')}
      />
    );
  }

  if (currentScreen === 'device') {
    return (
      <DeviceScreen
        onHome={() =>
          setCurrentScreen('home')
        }
        onGarden={() =>
          setCurrentScreen('garden')
        }
        onCreate={beginCreation}
        onProfile={() =>
          setCurrentScreen('profile')
        }
      />
    );
  }


  if (currentScreen === 'uploadPaper') {
    return (
      <UploadPaperArtworkScreen
        onBack={cancelPaperUpload}
        onSelected={(image) => {
          setPaperImage(image);
          setCurrentScreen('paperCorrection');
        }}
      />
    );
  }

  if (currentScreen === 'paperCorrection') {
    if (!paperImage) {
      return (
        <UploadPaperArtworkScreen
          onBack={cancelPaperUpload}
          onSelected={(image) => {
            setPaperImage(image);
            setCurrentScreen('paperCorrection');
          }}
        />
      );
    }

    return (
      <PaperPhotoCorrectionScreen
        image={paperImage}
        creationSession={creationSession}
        onBack={() => setCurrentScreen('uploadPaper')}
        onSaved={(artwork) => {
          setPendingArtwork(artwork);
          setPaperImage(null);
          setCurrentScreen('postMood');
        }}
      />
    );
  }

  if (
    currentScreen ===
    'dataManagement'
  ) {
    return (
      <DataManagementScreen
        onBack={() =>
          setCurrentScreen(
            'settings'
          )
        }
      />
    );
  }


  if (currentScreen === 'settings') {
    return (
      <SettingsScreen
        profile={userProfile}
        onOpenDataManagement={() =>
          setCurrentScreen(
            'dataManagement'
          )
        }
        onBack={() =>
          setCurrentScreen(
            settingsReturnScreen
          )
        }
        onSave={(nextProfile) => {
          void writeUserProfile(
            nextProfile,
          ).then((savedProfile) => {
            setUserProfile(
              savedProfile,
            );

            setCurrentScreen(
              settingsReturnScreen,
            );
          });
        }}
        onSignOut={() => {
          void signOutGuest();
        }}
      />
    );
  }

  if (currentScreen === 'favorites') {
    return (
      <FavoriteArtworksScreen
        onBack={() =>
          setCurrentScreen('profile')
        }
        onOpenArtwork={(artwork) => {
          setSelectedArtwork(
            artwork,
          );

          setArtworkDetailReturnScreen(
            'favorites',
          );

          setCurrentScreen(
            'artworkDetail',
          );
        }}
      />
    );
  }

  if (currentScreen === 'profile') {
    return (
      <ProfileScreen
        profile={userProfile}
        onHome={() => setCurrentScreen('home')}
        onOpenGarden={() => setCurrentScreen('garden')}
        onStartCreate={beginCreation}
        onOpenDevice={() =>
          setCurrentScreen('device')
        }
        onOpenSettings={() => {
          setSettingsReturnScreen(
            'profile'
          );

          setCurrentScreen(
            'settings'
          );
        }}
        onOpenFavorites={() =>
          setCurrentScreen('favorites')
        }
        onOpenArtwork={(artwork) => {
          setSelectedArtwork(artwork);
          setArtworkDetailReturnScreen('profile');
          setCurrentScreen('artworkDetail');
        }}
      />
    );
  }

  if (currentScreen === 'garden') {
    return (
      <GardenScreen
        onBack={() => setCurrentScreen('home')}
        onHome={() => setCurrentScreen('home')}
        onStartCreate={beginCreation}
        activeTab={gardenTab}
        onChangeTab={setGardenTab}
        onOpenArtwork={(artwork) => {
          setSelectedArtwork(artwork);
          setArtworkDetailReturnScreen('garden');
          setCurrentScreen('artworkDetail');
        }}
      />
    );
  }

  if (
    currentScreen ===
      'artworkDetail' &&
    selectedArtwork
  ) {
    return (
      <ArtworkDetailScreen
        artwork={
          selectedArtwork
        }
        onBack={() =>
          setCurrentScreen(
            artworkDetailReturnScreen
          )
        }
        onPrivacyChange={(privacy) =>
          updateSelectedArtworkPrivacy(
            selectedArtwork.id,
            privacy
          )
        }
        onDelete={() =>
          deleteSelectedArtwork(
            selectedArtwork.id
          )
        }
      />
    );
  }

  if (currentScreen === 'todayFlower' && selectedArtwork) {
    return (
      <TodayFlowerScreen
        artwork={selectedArtwork}
        onViewDetail={() => {
          setArtworkDetailReturnScreen('home');
          setCurrentScreen('artworkDetail');
        }}
        onHome={() => setCurrentScreen('home')}
      />
    );
  }

  if (currentScreen === 'mood') {
    return (
      <MoodEntryScreen
        initialMoodText={creationSession?.moodBefore?.text ?? ''}
        initialMoodSource={creationSession?.moodBefore?.source ?? 'skip'}
        onBack={() => setCurrentScreen('home')}
        onContinue={(mood) => {
          saveMoodToSession(mood);
          setCurrentScreen('recommend');
        }}
        onPickPattern={(mood) => {
          saveMoodToSession(mood);
          setCurrentScreen('selectPattern');
        }}
        onOpenHistory={(mood) => {
          saveMoodToSession(mood);
          setCurrentScreen('history');
        }}

        onOpenSettings={(mood) => {
          /*
           * 打开设置前先保存当前输入，
           * 避免从设置返回后心情文字丢失。
           */
          saveMoodToSession(mood);

          setSettingsReturnScreen(
            'mood'
          );

          setCurrentScreen(
            'settings'
          );
        }}
      />
    );
  }

  if (currentScreen === 'postMood') {
    return (
      <PostMoodScreen
        beforeMoodText={creationSession?.moodBefore?.text ?? ''}
        creationMode={creationSession?.creationMode ?? null}
        onComplete={completePostMood}
      />
    );
  }

  if (currentScreen === 'history') {
    return (
      <HistoryScreen
        onBack={() => setCurrentScreen('mood')}
        onMood={() => setCurrentScreen('mood')}
        onPickPattern={() => setCurrentScreen('selectPattern')}
        onRestoreDraft={(draft) => {
          const restoredPattern =
            restorePatternFromDraft(draft);

          setSelectedPattern(
            restoredPattern
          );

          setPendingArtwork(null);
          setPaperImage(null);

          setCreationSession(
            (current) => ({
              ...(
                current ??
                createUserCreationSession()
              ),

              selectedPattern:
                restoredPattern,

              selectionSource:
                'draft',

              creationMode:
                'digital',
            }),
          );

          setDraftToRestore(draft);

          setDrawingReturnScreen(
            'history'
          );

          setCurrentScreen(
            'drawing'
          );
        }}
      />
    );
  }

  if (currentScreen === 'recommend') {
    return (
      <PatternRecommendScreen
        initialDraftColor={userProfile.defaultDraftColor}
        moodText={creationSession?.moodBefore?.text ?? ''}
        recommendation={creationSession?.recommendation ?? null}
        onBack={() => setCurrentScreen('mood')}

        onOpenSettings={() => {
          setSettingsReturnScreen(
            'recommend'
          );

          setCurrentScreen(
            'settings'
          );
        }}

        onPickPattern={() => setCurrentScreen('selectPattern')}
        onContinue={(pattern) => choosePattern(pattern, 'recommend', 'recommend')}
      />
    );
  }

  if (currentScreen === 'selectPattern') {
    return (
      <SelectPatternScreen
        initialDifficulty={userProfile.defaultPatternDifficulty}
        initialDraftColor={userProfile.defaultDraftColor}
        onBack={() => setCurrentScreen('mood')}
        onMood={() => setCurrentScreen('mood')}
        onOpenHistory={() => setCurrentScreen('history')}
        onContinue={(pattern) => choosePattern(pattern, 'manual', 'selectPattern')}
      />
    );
  }

  if (currentScreen === 'drawing') {
    return (
      <PencilKitDrawingScreen
        onBack={() => setCurrentScreen(drawingReturnScreen)}
        onSaved={(artwork) => {
          setPendingArtwork(artwork);
          setDraftToRestore(null);
          setCurrentScreen('postMood');
        }}
        pattern={selectedPattern}
        creationSession={creationSession}
        initialDraft={draftToRestore}
      />
    );
  }

  return (
    <LoginScreen
      onGuestMode={() => {
        void enterGuestMode();
      }}
    />
  );
}
