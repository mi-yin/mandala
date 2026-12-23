import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useResponsiveLayout } from '../styles/responsive';
import type {
  PostMoodEntryValue,
  PostMoodIntensity,
  PostMoodLabel,
} from '../types/creationSession';

type PostMoodScreenProps = {
  beforeMoodText?: string;
  creationMode?: 'digital' | 'paper' | null;
  onComplete: (value: PostMoodEntryValue) => Promise<void> | void;
};

type MoodOption = {
  label: PostMoodLabel;
  icon: keyof typeof Ionicons.glyphMap;
};

const moodOptions: MoodOption[] = [
  { label: '平静', icon: 'water-outline' },
  { label: '放松', icon: 'leaf-outline' },
  { label: '开心', icon: 'sunny-outline' },
  { label: '有力量', icon: 'sparkles-outline' },
  { label: '仍然紧张', icon: 'pulse-outline' },
  { label: '疲惫', icon: 'moon-outline' },
];

const intensityOptions: PostMoodIntensity[] = [1, 2, 3, 4, 5];

export function PostMoodScreen({ beforeMoodText = '', creationMode = 'digital', onComplete }: PostMoodScreenProps) {
  const layout = useResponsiveLayout();

  const contentWidth =
    Math.min(layout.width, layout.contentMaxWidth) -
    layout.contentPadding * 2;

  const moodColumns = layout.isTablet ? 3 : 2;

  const moodCardWidth =
    (contentWidth - 12 * (moodColumns - 1)) / moodColumns;

  const [selectedMood, setSelectedMood] = useState<PostMoodLabel | null>(null);
  const [intensity, setIntensity] = useState<PostMoodIntensity | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPaper = creationMode === 'paper';
  const eyebrowText = isPaper ? '作品记录' : '创作后状态';
  const titleText = isPaper ? '纸质作品已保存' : '创作完成了';
  const subtitleText = isPaper ? '如果愿意，也可以记录一下此刻的状态' : '现在的你，感觉怎么样？';

  const submit = async (skipped: boolean) => {
    if (isSubmitting) return;

    if (!skipped && !selectedMood) {
      Alert.alert('请选择现在的心情', '选一个最接近你此刻感受的状态即可。');
      return;
    }

    setIsSubmitting(true);
    try {
      await onComplete({
        label: skipped ? null : selectedMood,
        intensity: skipped ? null : intensity,
        text: skipped ? '' : note.trim(),
        skipped,
      });
    } catch {
      Alert.alert('记录失败', '作品已经安全保存，请稍后再试一次。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer horizontalPadding={false} backgroundColor="#FAFBFB">
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: undefined,
            paddingHorizontal: layout.contentPadding,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerIconWrap}>
            <Ionicons name="checkmark-circle" size={26} color="#18B7AA" />
          </View>
          <TouchableOpacity
            onPress={() => void submit(true)}
            disabled={isSubmitting}
            activeOpacity={0.7}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>暂时跳过</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>{eyebrowText}</Text>
        <Text style={styles.title}>{titleText}</Text>
        <Text style={styles.subtitle}>{subtitleText}</Text>

        {beforeMoodText.trim() ? (
          <View style={styles.beforeCard}>
            <Text style={styles.beforeLabel}>开始创作前</Text>
            <Text style={styles.beforeText} numberOfLines={3}>
              {beforeMoodText.trim()}
            </Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>选择最接近此刻的状态</Text>
          <View style={styles.moodGrid}>
            {moodOptions.map((option) => {
              const active = selectedMood === option.label;
              return (
                <TouchableOpacity
                  key={option.label}
                  style={[
                    styles.moodCard,
                    { width: moodCardWidth },
                    active && styles.moodCardActive,
                  ]}
                  onPress={() => setSelectedMood(option.label)}
                  activeOpacity={0.78}
                >
                  <View style={[styles.moodIconWrap, active && styles.moodIconWrapActive]}>
                    <Ionicons
                      name={option.icon}
                      size={24}
                      color={active ? '#FFFFFF' : '#18B7AA'}
                    />
                  </View>
                  <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>这种感受有多明显？</Text>
            <Text style={styles.optionalText}>可选</Text>
          </View>
          <View style={styles.intensityRow}>
            {intensityOptions.map((value) => {
              const active = intensity === value;
              return (
                <TouchableOpacity
                  key={value}
                  style={[styles.intensityButton, active && styles.intensityButtonActive]}
                  onPress={() => setIntensity(value)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.intensityNumber, active && styles.intensityNumberActive]}>
                    {value}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.intensityLegend}>
            <Text style={styles.legendText}>轻微</Text>
            <Text style={styles.legendText}>强烈</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>想留下一句话吗？</Text>
            <Text style={styles.optionalText}>可选</Text>
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="例如：感觉比刚开始的时候放松了一点。"
            placeholderTextColor="#A5B2B8"
            multiline
            maxLength={160}
            style={styles.noteInput}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>{note.length}/160</Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
          onPress={() => void submit(false)}
          disabled={isSubmitting}
          activeOpacity={0.82}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.primaryButtonText}>完成记录</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.privacyHint}>这条记录只用于你的个人创作回顾。</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFBFB',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingTop: 28,
    paddingBottom: 44,
  },
  headerRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E7F8F6',
  },
  skipButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#78909C',
  },
  eyebrow: {
    marginTop: 28,
    color: '#18B7AA',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 8,
    color: '#263238',
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 8,
    color: '#607D8B',
    fontSize: 16,
    lineHeight: 24,
  },
  beforeCard: {
    marginTop: 24,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: '#F0FAF9',
    borderWidth: 1,
    borderColor: '#D8EFEC',
  },
  beforeLabel: {
    color: '#168D84',
    fontSize: 13,
    fontWeight: '700',
  },
  beforeText: {
    marginTop: 7,
    color: '#455A64',
    fontSize: 16,
    lineHeight: 24,
  },
  section: {
    marginTop: 30,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#263238',
    fontSize: 18,
    fontWeight: '700',
  },
  optionalText: {
    color: '#90A4AE',
    fontSize: 13,
  },
  moodGrid: {
    marginTop: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  moodCard: {
    minHeight: 80,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  moodCardActive: {
    borderColor: '#18B7AA',
    backgroundColor: '#EAF9F7',
  },
  moodIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF9F7',
  },
  moodIconWrapActive: {
    backgroundColor: '#18B7AA',
  },
  moodLabel: {
    flexShrink: 1,
    color: '#455A64',
    fontSize: 16,
    fontWeight: '600',
  },
  moodLabelActive: {
    color: '#137F78',
    fontWeight: '800',
  },
  intensityRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 12,
  },
  intensityButton: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 62,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8EA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  intensityButtonActive: {
    borderColor: '#18B7AA',
    backgroundColor: '#18B7AA',
  },
  intensityNumber: {
    color: '#607D8B',
    fontSize: 18,
    fontWeight: '700',
  },
  intensityNumberActive: {
    color: '#FFFFFF',
  },
  intensityLegend: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendText: {
    color: '#90A4AE',
    fontSize: 12,
  },
  noteInput: {
    marginTop: 16,
    minHeight: 112,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8EA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#34454D',
    fontSize: 16,
    lineHeight: 24,
  },
  counter: {
    marginTop: 7,
    alignSelf: 'flex-end',
    color: '#90A4AE',
    fontSize: 12,
  },
  primaryButton: {
    marginTop: 34,
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: '#18B7AA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonDisabled: {
    opacity: 0.56,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  privacyHint: {
    marginTop: 14,
    color: '#90A4AE',
    fontSize: 12,
    textAlign: 'center',
  },
});
